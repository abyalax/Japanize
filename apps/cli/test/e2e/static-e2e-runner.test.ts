import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import type { JsonObject, ScriptResult } from './cases/index.js';
import { questionsOf } from './cases/quiz-case.js';
import { CONCURRENCY, REPO, resultsOf } from './index.js';
import { cli, listCommands, makeEnv, parseEnvelope, runScript, writeScript } from './static-e2e-harness.js';

// ─────────────────────────────────────────────────────────────────────────────
// Seed dan determinisme
// ─────────────────────────────────────────────────────────────────────────────

describe('e2e statis: --seed', { concurrency: CONCURRENCY }, () => {
  const runQuizWithSeed = async (env: ReturnType<typeof makeEnv>, seed: number) =>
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

  test('seed sama menghasilkan soal yang sama', async () => {
    const env = makeEnv('seed-same');

    const [a, b] = await Promise.all([runQuizWithSeed(env, 11), runQuizWithSeed(env, 11)]);
    const prompts = (e: ScriptResult) => questionsOf(e.steps[0]).map((q) => q.prompt);

    assert.equal(a.seed, 11);
    assert.deepEqual(prompts(a), prompts(b));
  });

  test('seed berbeda menghasilkan urutan berbeda', async () => {
    const env = makeEnv('seed-different');

    const [a, b] = await Promise.all([runQuizWithSeed(env, 11), runQuizWithSeed(env, 12)]);
    const prompts = (e: ScriptResult) => questionsOf(e.steps[0]).map((q) => q.prompt);

    assert.notDeepEqual(prompts(a), prompts(b));
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Format output
// ─────────────────────────────────────────────────────────────────────────────

describe('e2e statis: format output', { concurrency: CONCURRENCY }, () => {
  test('--compact menghasilkan satu baris JSON', async () => {
    const env = makeEnv('compact');

    const result = await cli(['version', '--compact', '--home', env.home, '--data', env.deck, '--fresh']);

    assert.equal(result.code, 0, result.stderr);
    assert.equal(result.stdout.trim().split('\n').length, 1);
    assert.equal(parseEnvelope(result, 'compact').steps[0].logs[0].startsWith('japanize v'), true);
  });

  test('--json tidak tercemar logger console', async () => {
    const env = makeEnv('json-logger');

    const result = await cli(['stats', '--json', '--home', env.home, '--data', env.deck, '--fresh'], {
      env: {
        JAPANIZE_LOG_ENABLED: 'true',
        JAPANIZE_LOG_LEVEL: 'debug',
        JAPANIZE_LOG_TO_CONSOLE: 'true',
        JAPANIZE_LOG_TO_FILE: 'false',
      },
    });

    assert.equal(parseEnvelope(result, 'noisy').steps[0].view?.kind, 'stats', 'log ke console tidak boleh mencemari stdout JSON');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Runtime configuration
// ─────────────────────────────────────────────────────────────────────────────

describe('e2e statis: --set', { concurrency: CONCURRENCY }, () => {
  test('--set k=v berlaku untuk perintah yang dijalankan', async () => {
    const env = makeEnv('set-flag');

    const result = await cli([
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

    assert.equal(result.code, 0, result.stderr);

    const config = parseEnvelope(result, 'set-flag').steps.at(-1)?.session?.config as JsonObject;

    assert.equal(config.mode, 'choice');
    assert.equal(config.direction, 'ja-id');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Jawaban otomatis
// ─────────────────────────────────────────────────────────────────────────────

describe('e2e statis: --answer dan --answers', { concurrency: CONCURRENCY }, () => {
  test('--answers menentukan verdict setiap soal berdasarkan urutan', async () => {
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

    const result = await cli([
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

    const results = resultsOf(parseEnvelope(result, 'answers').steps[0]);

    assert.deepEqual(
      results.map((item) => item.verdict),
      ['correct', 'wrong'],
    );
  });

  test('--answer menentukan verdict untuk satu soal', async () => {
    const env = makeEnv('answer-single');

    const result = await cli([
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

    const item = (parseEnvelope(result, 'translate').steps[0].session?.items as { grade?: { verdict: string } }[])[0];

    assert.equal(item.grade?.verdict, 'wrong');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Script execution
// ─────────────────────────────────────────────────────────────────────────────

describe('e2e statis: --script format teks', { concurrency: CONCURRENCY }, () => {
  test('komentar, baris kosong, opsi per langkah, dan jam sticky', async () => {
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

    const result = parseEnvelope(
      await cli(['--script', file, '--json', '--home', env.home, '--data', env.deck, '--fresh']),
      'script file',
    );

    assert.equal(result.steps.length, 4);

    for (const step of result.steps) {
      assert.equal(step.ok, true, `${step.input}: ${JSON.stringify(step.error)}`);
    }

    assert.equal((result.steps[3].view as { totals: { sessions: number } }).totals.sessions, 3);
  });
});

describe('e2e statis: --script stdin', { concurrency: CONCURRENCY }, () => {
  test('membaca script dari stdin menggunakan "-"', async () => {
    const env = makeEnv('script-stdin');

    const flow = [
      '# komentar diabaikan',
      '/quiz 1 -n 4 --auto wrong --seed 3',
      '/retry --auto correct',
      '/due --auto correct --now +2d',
      '/stats',
      '',
    ].join('\n');

    const result = parseEnvelope(
      await cli(['--script', '-', '--json', '--home', env.home, '--data', env.deck, '--fresh'], { input: flow }),
      'script stdin',
    );

    assert.equal(result.steps.length, 4);
    assert.equal((result.steps[3].view as { totals: { sessions: number } }).totals.sessions, 3);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Error handling dan bail
// ─────────────────────────────────────────────────────────────────────────────

describe('e2e statis: --bail', { concurrency: CONCURRENCY }, () => {
  test('tanpa --bail semua langkah tetap dijalankan', async () => {
    const env = makeEnv('no-bail');
    const file = writeScript(env, ['/version', '/hint', '/stats']);

    const result = parseEnvelope(
      await cli(['--script', file, '--json', '--home', env.home, '--data', env.deck, '--fresh']),
      'no bail',
    );

    assert.equal(result.steps.length, 3);
    assert.equal(result.exitCode, 1);
  });

  test('--bail menghentikan script pada galat pertama', async () => {
    const env = makeEnv('bail');
    const file = writeScript(env, ['/version', '/hint', '/stats']);

    const result = await cli(['--script', file, '--json', '--bail', '--home', env.home, '--data', env.deck, '--fresh']);

    assert.equal(result.code, 1);
    assert.equal(parseEnvelope(result, 'bail').steps.length, 2);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Exit codes
// ─────────────────────────────────────────────────────────────────────────────

describe('e2e statis: exit codes', { concurrency: CONCURRENCY }, () => {
  test('mengembalikan 0 untuk perintah sukses', async () => {
    const env = makeEnv('exit-success');

    assert.equal((await cli(['version', '--home', env.home, '--data', env.deck, '--fresh'])).code, 0);
  });

  test('mengembalikan 1 untuk perintah gagal dan 2 untuk salah pakai runner', async () => {
    const env = makeEnv('exit-errors');
    const common = ['--home', env.home, '--data', env.deck, '--fresh'];

    assert.equal((await cli(['hint', ...common])).code, 1);

    const unknown = await cli(['tidak-ada-command', '--json', ...common]);
    assert.equal(unknown.code, 1);

    const step = parseEnvelope(unknown, 'unknown').steps[0];
    assert.equal(step.error?.kind, 'unknown-command');
    assert.ok(step.error?.hint);

    const misuse = await cli(common);
    assert.equal(misuse.code, 2);
    assert.ok(misuse.stderr.length > 0);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Command help
// ─────────────────────────────────────────────────────────────────────────────

describe('e2e statis: command help', { concurrency: CONCURRENCY }, () => {
  test('/help menampilkan detail setiap command', async () => {
    const commands = await listCommands();
    const env = makeEnv('help-each');

    const paths = commands.filter((command) => command.path[0] !== 'dashboard').map((command) => command.path.join(' '));

    const { envelope } = await runScript(
      env,
      paths.map((path) => `/help ${path}`),
    );

    for (const [index, path] of paths.entries()) {
      const logs = envelope.steps[index].logs.join('\n');

      assert.ok(logs.length > 0, `/help ${path}: KOSONG`);
      assert.doesNotMatch(logs, /tidak dikenal/, `/help ${path}`);
      assert.ok(logs.includes('Grup:'), `/help ${path}: tidak memuat grup`);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Logging
// ─────────────────────────────────────────────────────────────────────────────

describe('e2e statis: logging', { concurrency: CONCURRENCY }, () => {
  test('logger menulis file log untuk jejak hasil e2e', () => {
    const dir = process.env.JAPANIZE_E2E_LOG_DIR ?? join(REPO, 'logs');

    const files = existsSync(dir) ? readdirSync(dir).filter((file) => /^japanize-\d{4}-\d{2}-\d{2}\.log$/.test(file)) : [];

    assert.ok(files.length > 0, `tidak ada file log di ${dir}`);

    const content = readFileSync(join(dir, files.sort().at(-1) as string), 'utf8');

    assert.match(content, /\[INFO\] \[e2e\] mulai/);
  });
});
