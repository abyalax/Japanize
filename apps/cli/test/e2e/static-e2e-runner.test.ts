/**
 * E2E jalur statis (`japanize run`) lewat PROSES SUNGGUHAN: opsi runner dan kode keluar.
 * Memeriksa --seed, --now, --set, --bail, --compact, stdin, dan kode keluar.
 * Infrastruktur bersama ada di support/static-e2e-harness.ts; dokumentasi lengkap di static-e2e.test.ts.
 */
// biome-ignore-all lint/complexity/noExcessiveLinesPerFunction: Test infrastructure with related runner options grouped for cohesion
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import type { JsonObject, ScriptResult } from './cases/index.js';
import { questionsOf } from './cases/quiz-case.js';
import { CONCURRENCY, REPO, resultsOf } from './index.js';
import { cli, listCommands, makeEnv, parseEnvelope, runScript, writeScript } from './static-e2e-harness.js';

// ──────────────────────────────────────────────────────────────────────────────────────
// Opsi runner
// ──────────────────────────────────────────────────────────────────────────────────────

describe('e2e statis: opsi runner dan kode keluar', { concurrency: CONCURRENCY }, () => {
  test('--seed deterministik: seed sama = soal sama, seed beda = urutan beda; seed dilaporkan di JSON', async () => {
    const env = makeEnv('seed');
    const run = async (seed: number) =>
      parseEnvelope(
        await cli([
          'quiz',
          'all',
          '-n',
          '8',
          '--auto',
          'correct',
          '--seed',
          String(seed),
          '--json',
          '--home',
          env.home,
          '--data',
          env.deck,
          '--fresh',
        ]),
        `seed ${seed}`,
      );
    const [a, b, c] = [await run(11), await run(11), await run(12)];
    const prompts = (e: ScriptResult) => questionsOf(e.steps[0]).map((q) => q.prompt);
    assert.equal(a.seed, 11);
    assert.deepEqual(prompts(a), prompts(b));
    assert.notDeepEqual(prompts(a), prompts(c));
  });

  test('--compact = satu baris JSON; --json = dokumen pretty; stdout murni JSON walau logger console aktif', async () => {
    const env = makeEnv('compact');
    const compact = await cli(['version', '--compact', '--home', env.home, '--data', env.deck, '--fresh']);
    assert.equal(compact.code, 0, compact.stderr);
    assert.equal(compact.stdout.trim().split('\n').length, 1);
    assert.equal(parseEnvelope(compact, 'compact').steps[0].logs[0].startsWith('japanize v'), true);
    const noisy = await cli(['stats', '--json', '--home', env.home, '--data', env.deck, '--fresh'], {
      env: {
        JAPANIZE_LOG_ENABLED: 'true',
        JAPANIZE_LOG_LEVEL: 'debug',
        JAPANIZE_LOG_TO_CONSOLE: 'true',
        JAPANIZE_LOG_TO_FILE: 'false',
      },
    });
    assert.equal(parseEnvelope(noisy, 'noisy').steps[0].view?.kind, 'stats', 'log ke console tidak boleh mencemari stdout JSON');
  });

  test('--set k=v dijalankan sebelum perintah dan berlaku untuk perintah itu', async () => {
    const env = makeEnv('set-flag');
    const run = await cli([
      'quiz',
      '1',
      '-n',
      '3',
      '--auto',
      'correct',
      '--set',
      'mode=choice',
      '--set',
      'direction=ja-id',
      '--json',
      '--home',
      env.home,
      '--data',
      env.deck,
      '--fresh',
    ]);
    assert.equal(run.code, 0, run.stderr);
    const config = parseEnvelope(run, 'set-flag').steps.at(-1)?.session?.config as JsonObject;
    assert.equal(config.mode, 'choice');
    assert.equal(config.direction, 'ja-id');
  });

  test('--answer / --answers: jawaban per soal berurutan menentukan verdict', async () => {
    const env = makeEnv('answers');
    const probe = await cli([
      'quiz',
      '1',
      '-n',
      '2',
      '--no-shuffle',
      '--json',
      '--home',
      env.home,
      '--data',
      env.deck,
      '--fresh',
    ]);
    const keys = questionsOf(parseEnvelope(probe, 'preview').steps[0]).map((q) => (q.answers as string[])[0]);
    assert.equal(keys.length, 2);
    const run = await cli([
      'quiz',
      '1',
      '-n',
      '2',
      '--no-shuffle',
      '--answers',
      JSON.stringify([keys[0], 'zzzz']),
      '--json',
      '--home',
      env.home,
      '--data',
      env.deck,
      '--fresh',
    ]);
    const results = resultsOf(parseEnvelope(run, 'answers').steps[0]);
    assert.deepEqual(
      results.map((r) => r.verdict),
      ['correct', 'wrong'],
    );
    const single = await cli([
      'translate',
      'id-ja',
      '1',
      '--answer',
      'zzzz',
      '--json',
      '--home',
      env.home,
      '--data',
      env.deck,
      '--fresh',
    ]);
    assert.equal(
      (parseEnvelope(single, 'translate').steps[0].session?.items as { grade?: { verdict: string } }[])[0].grade?.verdict,
      'wrong',
    );
  });

  test('--script: format teks (komentar, opsi per langkah, jam sticky) dan stdin ("-")', async () => {
    const env = makeEnv('script-text');
    const flow = [
      '# komentar diabaikan',
      '/quiz 1 -n 4 --auto wrong --seed 3',
      '/retry --auto correct',
      '/due --auto correct --now +2d',
      '/stats',
      '',
    ].join('\n');
    const file = join(env.tmp, 'flow.txt');
    writeFileSync(file, flow);
    const viaFile = parseEnvelope(
      await cli(['--script', file, '--json', '--home', env.home, '--data', env.deck, '--fresh']),
      'script file',
    );
    assert.equal(viaFile.steps.length, 4, '4 langkah (komentar & baris kosong dilewati)');
    for (const s of viaFile.steps) assert.equal(s.ok, true, `${s.input}: ${JSON.stringify(s.error)}`);
    assert.equal((viaFile.steps[3].view as { totals: { sessions: number } }).totals.sessions, 3);
    const viaStdin = parseEnvelope(
      await cli(['--script', '-', '--json', '--home', makeEnv('script-stdin').home, '--data', env.deck, '--fresh'], {
        input: flow,
      }),
      'script stdin',
    );
    assert.equal(viaStdin.steps.length, 4);
    assert.equal((viaStdin.steps[3].view as { totals: { sessions: number } }).totals.sessions, 3);
  });

  test('--bail menghentikan skrip di galat pertama; tanpa --bail semua langkah jalan', async () => {
    const env = makeEnv('bail');
    const steps = ['/version', '/hint', '/stats'];
    const file = writeScript(env, steps);
    const base = ['--script', file, '--json', '--home', env.home, '--data', env.deck, '--fresh'];
    const noBail = parseEnvelope(await cli(base), 'no bail');
    assert.equal(noBail.steps.length, 3);
    assert.equal(noBail.exitCode, 1);
    const bail = await cli([...base, '--bail']);
    assert.equal(bail.code, 1);
    assert.equal(parseEnvelope(bail, 'bail').steps.length, 2);
  });

  test('kode keluar: 0 sukses, 1 langkah gagal / perintah tidak dikenal, 2 salah pakai runner', async () => {
    const env = makeEnv('exit-codes');
    const common = ['--home', env.home, '--data', env.deck, '--fresh'];
    assert.equal((await cli(['version', ...common])).code, 0);
    assert.equal((await cli(['hint', ...common])).code, 1);
    const unknown = await cli(['tidak-ada-command', '--json', ...common]);
    assert.equal(unknown.code, 1);
    const step = parseEnvelope(unknown, 'unknown').steps[0];
    assert.equal(step.error?.kind, 'unknown-command');
    assert.ok(step.error?.hint, 'unknown-command harus memberi hint');
    const misuse = await cli([...common]);
    assert.equal(misuse.code, 2);
    assert.ok(misuse.stderr.length > 0, 'salah pakai runner harus menjelaskan di stderr');
  });

  test('/help <command> memberi detail untuk setiap command (bukan "tidak dikenal")', async () => {
    const commands = await listCommands();
    const env = makeEnv('help-each');
    const paths = commands.filter((c) => c.path[0] !== 'dashboard').map((c) => c.path.join(' '));
    const { envelope } = await runScript(
      env,
      paths.map((p) => `/help ${p}`),
    );
    for (const [i, path] of paths.entries()) {
      const logs = envelope.steps[i].logs.join('\n');
      assert.ok(logs.length > 0, `/help ${path}: KOSONG`);
      assert.doesNotMatch(logs, /tidak dikenal/, `/help ${path}`);
      assert.ok(logs.includes('Grup:'), `/help ${path}: tidak memuat grup`);
    }
  });

  test('logger e2e menulis file log (fitur logging bawaan dipakai untuk jejak hasil)', () => {
    const dir = process.env.JAPANIZE_E2E_LOG_DIR ?? join(REPO, 'logs');
    const files = existsSync(dir) ? readdirSync(dir).filter((f) => /^japanize-\d{4}-\d{2}-\d{2}\.log$/.test(f)) : [];
    assert.ok(files.length > 0, `tidak ada file log di ${dir}`);
    const content = readFileSync(join(dir, files.sort().at(-1) as string), 'utf8');
    assert.match(content, /\[INFO\] \[e2e\] mulai/);
  });
});
