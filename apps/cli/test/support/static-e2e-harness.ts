/**
 * Infrastruktur bersama untuk test E2E jalur statis (`japanize run`): spawn proses CLI sungguhan,
 * parse envelope JSON / blok teks, folder kerja per kasus, dan logger hasil. Mengimpor modul ini
 * mendaftarkan hook before/after yang menyiapkan deck fixture sementara untuk file test pengimpor.
 */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, before } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createLogger, LogLevel } from '@japanize/shared/logger';
import { bundledGrammar } from '../../src/shared/lib/grammar';

export const HERE = dirname(fileURLToPath(import.meta.url));
export const REPO = resolve(HERE, '../../../..');
export const ENTRY = join(REPO, 'apps/cli/src/app/index.tsx');
export const FIXED_NOW = '2026-01-01T00:00:00Z';
export const SEED = 7;
export const CONCURRENCY = Math.min(8, Math.max(2, availableParallelism()));
export const TIMEOUT_MS = 120_000;

/** Deck fixture: 2 pelajaran x 6 kata (cukup untuk quiz pilihan ganda 4 opsi dan -n 4). */
export const LESSON_FIXTURE_JSON = JSON.stringify(
  [
    {
      id: 3,
      topic: 'tanya_identitas',
      lesson: 1,
      slots: { subjek: { category: ['pronoun', 'person_generic'], exclude_subcategory: ['first_person'] } },
      variants: {
        base: { structure: [{ slot: 'subjek' }, { particle: 'は' }, { fixed: 'だれ' }, { ending: 'ですか' }] },
      },
    },
  ],
  null,
  2,
);

export const FIXTURE_CSV = [
  'id,word,category,subcategory,arti,lesson,notes',
  'a1,わたし,pronoun,first,saya,1,',
  'a2,あなた,pronoun,second,kamu,1,',
  'a3,せんせい,profession,x,guru,1,',
  'a4,がくせい,profession,x,mahasiswa,1,',
  'a5,ともだち,noun,x,teman,1,',
  'a6,にほん,country,x,jepang,1,',
  'b1,ねこ,noun,animal,kucing,2,',
  'b2,いぬ,noun,animal,anjing,2,',
  'b3,ほん,noun,thing,buku,2,',
  'b4,みず,noun,thing,air,2,',
  'b5,ごはん,noun,food,nasi,2,',
  'b6,さかな,noun,food,ikan,2,',
  '',
].join('\n');

export const EXTRA_CSV = [
  'id,word,category,subcategory,arti,lesson,notes',
  'x1,くるま,noun,vehicle,mobil,7,',
  'x2,でんしゃ,noun,vehicle,kereta listrik,7,',
  '',
].join('\n');

export const FIXTURE_WORDS = 12;
export const PATTERN_COUNT = bundledGrammar().length;

// biome-ignore lint/suspicious/noExplicitAny: <>
export type Json = Record<string, any>;

export interface Run {
  code: number;
  stdout: string;
  stderr: string;
}

export interface StepJson {
  ok: boolean;
  input: string;
  command: string | null;
  args: string[];
  logs: string[];
  screen: string | null;
  view: Json | null;
  session: Json | null;
  error: { kind: string; message: string; hint?: string } | null;
  exit: boolean;
}

export interface Envelope {
  ok: boolean;
  exitCode: number;
  seed: number;
  home: string;
  dataDir: string | null;
  steps: StepJson[];
}

export type Step = string | { command: string; answers?: string[] };

export let workRoot = '';
export let deckDir = '';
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

export function cli(args: string[], opts: { input?: string; env?: Record<string, string> } = {}): Promise<Run> {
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

export function parseEnvelope(run: Run, label: string): Envelope {
  try {
    return JSON.parse(run.stdout) as Envelope;
  } catch {
    throw new assert.AssertionError({
      message: `${label}: stdout bukan satu dokumen JSON (kode ${run.code}).\nstdout: ${run.stdout.slice(0, 400)}\nstderr: ${run.stderr.slice(0, 400)}`,
    });
  }
}

/** Blok teks tiap langkah: potong stdout pada baris "$ <perintah>". */
export function textBlocks(stdout: string): Array<{ header: string; body: string }> {
  const blocks: Array<{ header: string; body: string }> = [];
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

export const hasPayload = (step: StepJson): boolean =>
  step.logs.length > 0 || step.view !== null || step.session !== null || step.error !== null;

export function stepText(step: Step): string {
  return typeof step === 'string' ? step : step.command;
}

/** Folder kerja per kasus: home DB terpisah, jadi kasus tidak saling mempengaruhi dan bisa paralel. */
export function makeEnv(label: string) {
  const dir = mkdtempSync(join(workRoot, `${label.replace(/[^a-z0-9]+/gi, '-').slice(0, 24)}-`));
  const home = join(dir, 'home');
  mkdirSync(home, { recursive: true });
  return {
    tmp: dir,
    home,
    deck: deckDir,
    /** Panggil CLI dengan home + deck milik kasus ini (untuk persiapan/pemeriksaan di luar skrip). */
    cli: (args: string[]) => cli([...args, '--home', home, '--data', deckDir, '--now', FIXED_NOW, '--seed', String(SEED)]),
  };
}
export type Env = ReturnType<typeof makeEnv>;

export function writeScript(env: Env, steps: Step[]): string {
  const file = join(env.tmp, `flow-${readdirSync(env.tmp).length}.json`);
  writeFileSync(file, JSON.stringify({ seed: SEED, now: FIXED_NOW, steps }));
  return file;
}

/** Jalankan beberapa langkah dalam SATU proses (state ikut). Mengembalikan envelope JSON + keluaran teks. */
export async function runScript(env: Env, steps: Step[], opts: { text?: boolean } = {}) {
  const file = writeScript(env, steps);
  const base = ['--script', file, '--home', env.home, '--data', env.deck];
  const json = await cli([...base, '--json']);
  const envelope = parseEnvelope(json, steps.map(stepText).join(' ; '));
  let text: Run | undefined;
  if (opts.text) {
    // Teks memakai home baru agar state awalnya sama dengan proses JSON.
    const textEnv = makeEnv('text');
    const textFile = writeScript(textEnv, steps);
    text = await cli(['--script', textFile, '--home', textEnv.home, '--data', env.deck]);
  }
  return { json, envelope, text };
}

export function logRun(label: string, mode: string, run: Run, extra: Json = {}): void {
  const meta = { label, mode, code: run.code, stdoutBytes: run.stdout.length, stderrBytes: run.stderr.length, ...extra };
  if (run.code === 0 || run.code === 1) logger.info(`[e2e] ${label}`, meta);
  else logger.error(`[e2e] ${label}`, { ...meta, stderr: run.stderr.slice(0, 300) });
}

before(() => {
  workRoot = mkdtempSync(join(tmpdir(), 'japanize-e2e-'));
  deckDir = join(workRoot, 'deck');
  mkdirSync(deckDir, { recursive: true });
  writeFileSync(join(deckDir, 'kosakata.csv'), FIXTURE_CSV);
  // lesson.json hanya untuk /kalimat (pola 3 saja, supaya fixture kecil cukup untuk membuat soal).
  writeFileSync(join(deckDir, 'lesson.json'), LESSON_FIXTURE_JSON);
  logger.info('[e2e] mulai', { workRoot, node: process.version });
});

after(() => {
  logger.info('[e2e] selesai');
  rmSync(workRoot, { recursive: true, force: true });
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
