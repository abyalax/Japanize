/**
 * Infrastruktur bersama untuk test E2E jalur statis (`japanize run`): spawn proses CLI sungguhan,
 * parse envelope JSON / blok teks, folder kerja per kasus, dan logger hasil. Mengimpor modul ini
 * mendaftarkan hook before/after yang menyiapkan deck fixture sementara untuk file test pengimpor.
 */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before } from 'node:test';
import { createLogger, LogLevel } from '@japanize/shared/logger';
import { configDirectory, ENTRY, FIXED_NOW, FIXTURE_CSV, LESSON_FIXTURE_JSON, REPO, SEED, TIMEOUT_MS } from '.';
import type { ProcessResult, ScriptResult, ScriptRunResult, ScriptStep, StepResult, TextBlock } from './cases';

export const logger = createLogger({
  enabled: true,
  level: LogLevel.DEBUG,
  logDir: process.env.JAPANIZE_E2E_LOG_DIR ?? join(REPO, 'logs'),
  logToFile: true,
  logToConsole: false,
});

/** Env anak proses yang hermetis: tidak ikut JAPANIZE_* milik mesin yang menjalankan test. */
export function childEnv(extra: Record<string, string> = {}): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (!key.startsWith('JAPANIZE_')) env[key] = value;
  }
  return {
    ...env,
    FORCE_COLOR: '0',
    NO_COLOR: undefined,
    ...extra,
  };
}

export function cli(args: string[], opts: { input?: string; env?: Record<string, string> } = {}): Promise<ProcessResult> {
  return new Promise((resolveRun) => {
    const child = execFile(
      process.execPath,
      ['--import', 'tsx', ENTRY, 'run', ...args],
      { cwd: REPO, env: childEnv(opts.env), maxBuffer: 64 * 1024 * 1024, timeout: TIMEOUT_MS },
      (error, stdout, stderr) => {
        const code = error ? (typeof error.code === 'number' ? error.code : 1) : 0;
        resolveRun({ code, stdout: String(stdout), stderr: String(stderr) });
      },
    );
    if (opts.input !== undefined) child.stdin?.end(opts.input);
    else child.stdin?.end();
  });
}

export function parseEnvelope(run: ProcessResult, label: string): ScriptResult {
  try {
    return JSON.parse(run.stdout) as ScriptResult;
  } catch {
    throw new assert.AssertionError({
      message: `${label}: stdout bukan satu dokumen JSON (kode ${run.code}).\nstdout: ${run.stdout.slice(0, 400)}\nstderr: ${run.stderr.slice(0, 400)}`,
    });
  }
}

/** Blok teks tiap langkah: potong stdout pada baris "$ <perintah>". */
export function textBlocks(stdout: string): TextBlock[] {
  const blocks: TextBlock[] = [];
  let current: { header: string; lines: string[] } | null = null;
  for (const line of stdout.split('\n')) {
    if (line.startsWith('$ ')) {
      if (current) blocks.push({ header: current.header, body: current.lines.join('\n').trim() });
      current = { header: line.slice(2), lines: [] };
    } else if (current) {
      current.lines.push(line);
    }
  }
  if (current) blocks.push({ header: current.header, body: current.lines.join('\n').trim() });
  return blocks;
}

export const hasPayload = (step: StepResult): boolean =>
  step.logs.length > 0 || step.view !== null || step.session !== null || step.error !== null;

export function stepText(step: ScriptStep): string {
  return typeof step === 'string' ? step : step.command;
}

/** Folder kerja per kasus: home DB terpisah, jadi kasus tidak saling mempengaruhi dan bisa paralel. */
export function makeEnv(label: string) {
  const dir = mkdtempSync(join(configDirectory.workRoot, `${label.replace(/[^a-z0-9]+/gi, '-').slice(0, 24)}-`));
  const home = join(dir, 'home');
  mkdirSync(home, { recursive: true });
  return {
    tmp: dir,
    home,
    deck: configDirectory.deckDir,
    /** Panggil CLI dengan home + deck milik kasus ini (untuk persiapan/pemeriksaan di luar skrip). */
    cli: (args: string[]) =>
      cli([...args, '--home', home, '--data', configDirectory.deckDir, '--now', FIXED_NOW, '--seed', String(SEED)]),
  };
}

export type Env = ReturnType<typeof makeEnv>;

export function writeScript(env: Env, steps: ScriptStep[]): string {
  const file = join(env.tmp, `flow-${readdirSync(env.tmp).length}.json`);
  writeFileSync(file, JSON.stringify({ seed: SEED, now: FIXED_NOW, steps }));
  return file;
}

/** Jalankan beberapa langkah dalam SATU proses (state ikut). Mengembalikan envelope JSON + keluaran teks. */
export async function runScript(env: Env, steps: ScriptStep[], opts: { text?: boolean } = {}): Promise<ScriptRunResult> {
  const file = writeScript(env, steps);
  const base = ['--script', file, '--home', env.home, '--data', env.deck];
  const json = await cli([...base, '--json']);
  const envelope = parseEnvelope(json, steps.map(stepText).join(' ; '));
  let text: ProcessResult | undefined;
  if (opts.text) {
    // Teks memakai home baru agar state awalnya sama dengan proses JSON.
    const textEnv = makeEnv('text');
    const textFile = writeScript(textEnv, steps);
    text = await cli(['--script', textFile, '--home', textEnv.home, '--data', env.deck]);
  }
  return { json, envelope, text };
}

export function logRun(label: string, mode: string, run: ProcessResult, extra: Record<string, unknown> = {}): void {
  const meta = { label, mode, code: run.code, stdoutBytes: run.stdout.length, stderrBytes: run.stderr.length, ...extra };
  if (run.code === 0 || run.code === 1) logger.info(`[e2e] ${label}`, meta);
  else logger.error(`[e2e] ${label}`, { ...meta, stderr: run.stderr.slice(0, 300) });
}

before(() => {
  Object.assign(configDirectory, {
    workRoot: mkdtempSync(join(tmpdir(), 'japanize-e2e-')),
    deckDir: join(configDirectory.workRoot, 'deck'),
  });
  mkdirSync(configDirectory.deckDir, { recursive: true });
  writeFileSync(join(configDirectory.deckDir, 'kosakata.csv'), FIXTURE_CSV);
  // lesson.json hanya untuk /kalimat (pola 3 saja, supaya fixture kecil cukup untuk membuat soal).
  writeFileSync(join(configDirectory.deckDir, 'lesson.json'), LESSON_FIXTURE_JSON);
  logger.info('[e2e] mulai', { workRoot: configDirectory.workRoot, node: process.version });
});

after(() => {
  logger.info('[e2e] selesai');
  rmSync(configDirectory.workRoot, { recursive: true, force: true });
});

/** Node registry yang dilaporkan `japanize run --list --json`. */
export interface ListedCommand {
  name: string;
  path: string[];
  usage: string;
  aliases: string[];
  runnable: boolean;
  subcommands: string[];
}

export async function listCommands(): Promise<ListedCommand[]> {
  const run = await cli(['--list', '--json']);
  assert.equal(run.code, 0, run.stderr);
  return (JSON.parse(run.stdout) as { commands: ListedCommand[] }).commands;
}
