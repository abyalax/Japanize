/**
 * E2E jalur statis (`japanize run`) lewat PROSES SUNGGUHAN: flow stateful.
 * View yang kosong di DB baru harus terisi setelah state disiapkan.
 *
 * Infrastruktur bersama ada di support/static-e2e-harness.ts.
 */
import assert from 'node:assert/strict';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import type { JsonObject } from './cases/index.js';
import { questionsOf, WRONG_QUIZ } from './cases/quiz-case.js';
import { CONCURRENCY, EXTRA_CSV, FIXTURE_WORDS, PATTERN_COUNT } from './index.js';
import { cli, hasPayload, makeEnv, parseEnvelope, runScript, textBlocks } from './static-e2e-harness.js';

// ─────────────────────────────────────────────────────────────────────────────
// Fresh database
// ─────────────────────────────────────────────────────────────────────────────

describe('e2e statis: fresh DB statistics', { concurrency: CONCURRENCY }, () => {
  test('view read-only tetap menampilkan kondisi belum ada', async () => {
    const env = makeEnv('fresh-db-stats');
    const { envelope, text } = await runScript(env, ['/stats', '/weak', '/history', '/gstats'], { text: true });
    const [stats, weak, history, gstats] = envelope.steps;
    assert.equal((stats.view as { totals: { answers: number } }).totals.answers, 0);
    assert.equal((weak.view as { words: unknown[] }).words.length, 0);
    assert.equal((history.view as { sessions: unknown[] }).sessions.length, 0);

    assert.equal(
      (gstats.view as { patterns: unknown[] }).patterns.length,
      PATTERN_COUNT,
      '/gstats harus tetap mendaftar semua pola walau 0/0',
    );
    const blocks = textBlocks(text?.stdout ?? '');
    for (const block of blocks) {
      assert.notEqual(block.body, '', `${block.header}: teks KOSONG`);
    }
    assert.match(blocks[1].body, /Belum ada/);
    assert.match(blocks[2].body, /Belum ada/);
  });
});

describe('e2e statis: fresh DB due dan retry', { concurrency: CONCURRENCY }, () => {
  test('/due, /retry, dan /quiz --due menolak ketika belum ada kata jatuh tempo', async () => {
    const env = makeEnv('fresh-db-due');
    const { envelope } = await runScript(env, ['/due', '/retry', '/quiz --due']);
    for (const step of envelope.steps) {
      assert.equal(step.ok, false);
      assert.equal(step.error?.kind, 'usage');
      assert.ok(step.error?.message, `${step.input}: pesan galat kosong`);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Quiz state dan progress
// ─────────────────────────────────────────────────────────────────────────────

describe('e2e statis: quiz wrong statistics', { concurrency: CONCURRENCY }, () => {
  test('jawaban salah mengisi stats, weak, dan history', async () => {
    const env = makeEnv('after-quiz-stats');
    const { envelope } = await runScript(env, [WRONG_QUIZ, '/stats', '/weak', '/history']);
    const [, stats, weak, history] = envelope.steps;
    assert.equal((stats.view as { totals: { answers: number } }).totals.answers, 4);
    assert.equal((stats.view as { totals: { accuracy: number } }).totals.accuracy, 0);
    assert.equal((weak.view as { words: unknown[] }).words.length, 4);
    assert.equal((history.view as { sessions: unknown[] }).sessions.length, 1);
  });
});

describe('e2e statis: retry wrong words', { concurrency: CONCURRENCY }, () => {
  test('/retry mengulang hanya kata yang salah dan meningkatkan progres', async () => {
    const env = makeEnv('after-quiz-retry');
    const { envelope } = await runScript(env, [WRONG_QUIZ, '/stats', '/retry --auto correct', '/stats']);
    const [quiz, stats1, retry, stats2] = envelope.steps;
    const wrongWords = new Set(questionsOf(quiz).map((question) => question.prompt));
    assert.deepEqual(
      new Set(questionsOf(retry).map((question) => question.prompt)),
      wrongWords,
      '/retry harus mengulang kata yang salah saja',
    );
    assert.equal((retry.session as { summary: { correct: number } }).summary.correct, 4);
    assert.equal((stats1.view as { totals: { answers: number } }).totals.answers, 4);
    assert.equal((stats2.view as { totals: { answers: number; sessions: number } }).totals.answers, 8);
    assert.equal((stats2.view as { totals: { sessions: number } }).totals.sessions, 2);
  });
});

describe('e2e statis: due after retry', { concurrency: CONCURRENCY }, () => {
  test('/due --now +2d mengambil kata yang sudah jatuh tempo', async () => {
    const env = makeEnv('after-quiz-due');
    const { envelope, text } = await runScript(
      env,
      [WRONG_QUIZ, '/retry --auto correct', '/due --auto correct --now +2d', '/stats'],
      { text: true },
    );
    const [, , due, stats] = envelope.steps;
    assert.equal(due.ok, true, JSON.stringify(due.error));
    assert.ok(questionsOf(due).length > 0, '/due setelah +2d harus punya soal');
    assert.equal((stats.view as { totals: { sessions: number } }).totals.sessions, 3);
    for (const block of textBlocks(text?.stdout ?? '')) {
      assert.notEqual(block.body, '', `${block.header}: teks KOSONG`);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// SRS clock
// ─────────────────────────────────────────────────────────────────────────────

describe('e2e statis: SRS now', { concurrency: CONCURRENCY }, () => {
  test('--now menggeser tanggal jatuh tempo dan mengunci tanggal stats', async () => {
    const env = makeEnv('srs-now');
    const { envelope } = await runScript(env, [
      '/quiz 1 -n 4 --auto correct',
      '/due',
      '/due --auto correct --now +30d',
      '/stats',
    ]);
    const [, dueToday, dueLater, stats] = envelope.steps;
    assert.equal(dueToday.ok, false, 'tepat setelah dijawab benar, tidak ada yang jatuh tempo');
    assert.equal(dueLater.ok, true, JSON.stringify(dueLater.error));
    assert.ok(questionsOf(dueLater).length > 0);
    const days = (stats.view?.week as JsonObject).days as JsonObject[];
    assert.equal(days.at(-1)?.date, '2026-01-31', 'jam sticky: hari terakhir mingguan = FIXED_NOW + 30d');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Grammar statistics
// ─────────────────────────────────────────────────────────────────────────────

describe('e2e statis: grammar statistics', { concurrency: CONCURRENCY }, () => {
  test('/gstats dimulai tanpa kesalahan', async () => {
    const env = makeEnv('grammar-before');
    const { envelope } = await runScript(env, ['/gstats']);
    assert.equal((envelope.steps[0].view as { mistakes: { total: number } }).mistakes.total, 0);
  });

  test('/build dan /translate yang salah menambah kesalahan per pola', async () => {
    const env = makeEnv('grammar-after');
    const { envelope, text } = await runScript(
      env,
      ['/build n-wa-n-desu 2 --auto wrong', '/translate id-ja 2 --auto wrong', '/gstats'],
      { text: true },
    );
    const stats = envelope.steps[2];
    assert.equal((stats.view as { mistakes: { total: number } }).mistakes.total, 4, '2 kesalahan build + 2 translate');
    assert.match(textBlocks(text?.stdout ?? '')[2].body, /Kesalahan: 4/);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Vocabulary CRUD
// ─────────────────────────────────────────────────────────────────────────────

describe('e2e statis: vocabulary add', { concurrency: CONCURRENCY }, () => {
  test('/add menambahkan kata baru dan /words memperbarui jumlah', async () => {
    const env = makeEnv('crud-add');
    const { envelope } = await runScript(env, ['/add 1 kuruma | mobil kecil', '/words 1']);
    assert.match(envelope.steps[0].logs.join('\n'), /Ditambahkan: .*くるま = mobil kecil.*romaji → kana/);
    assert.equal(envelope.steps[1].view?.count, FIXTURE_WORDS + 1);
  });
});

describe('e2e statis: vocabulary search added word', { concurrency: CONCURRENCY }, () => {
  test('kata baru dapat dicari dengan romaji, katakana, hiragana, dan arti', async () => {
    const env = makeEnv('crud-search');

    const { envelope } = await runScript(env, [
      '/add 1 kuruma | mobil kecil',
      '/search kuruma',
      '/search クルマ',
      '/search くるま',
      '/search mobil kecil',
    ]);

    for (const step of envelope.steps.slice(1)) {
      assert.match(step.logs.join('\n'), /Ditemukan 1 kata/, `${step.input} harus menemukan kata baru`);
    }
  });
});

describe('e2e statis: vocabulary edit', { concurrency: CONCURRENCY }, () => {
  test('/edit mengganti kata lama dengan kata baru', async () => {
    const env = makeEnv('crud-edit');

    const { envelope } = await runScript(env, [
      '/add 1 kuruma | mobil kecil',
      '/edit 1 41 densha | kereta',
      '/search kuruma',
      '/search densha',
    ]);

    assert.match(envelope.steps[1].logs.join('\n'), /Diubah: .*でんしゃ = kereta/);
    assert.match(envelope.steps[2].logs.join('\n'), /Tidak ditemukan/);
    assert.match(envelope.steps[3].logs.join('\n'), /Ditemukan 1 kata/);
  });
});

describe('e2e statis: vocabulary remove', { concurrency: CONCURRENCY }, () => {
  test('/rm menghapus kata dan memperbarui jumlah vocabulary', async () => {
    const env = makeEnv('crud-remove');
    const { envelope } = await runScript(env, [
      '/add 1 kuruma | mobil kecil',
      '/edit 1 41 densha | kereta',
      '/rm 1 41',
      '/search densha',
      '/words 1',
    ]);
    assert.match(envelope.steps[2].logs.join('\n'), /Dihapus/);
    assert.match(envelope.steps[3].logs.join('\n'), /Tidak ditemukan/);
    assert.equal(envelope.steps[4].view?.count, FIXTURE_WORDS);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Search
// ─────────────────────────────────────────────────────────────────────────────

describe('e2e statis: search romaji dan katakana', { concurrency: CONCURRENCY }, () => {
  test('romaji dan katakana menemukan kata kana', async () => {
    const env = makeEnv('search');
    const { envelope } = await runScript(env, ['/search watashi', '/search sensei', '/search ワタシ']);

    for (const step of envelope.steps) {
      assert.match(step.logs.join('\n'), /Ditemukan \d+ kata/, `${step.input}: kosong`);
    }
  });
});

describe('e2e statis: search invalid', { concurrency: CONCURRENCY }, () => {
  test('kata yang tidak ditemukan dan argumen kosong memberi pesan', async () => {
    const env = makeEnv('search-invalid');
    const { envelope } = await runScript(env, ['/search zzzzzz', '/search']);

    assert.match(envelope.steps[0].logs.join('\n'), /Tidak ditemukan/);
    assert.equal(envelope.steps[1].error?.kind, 'usage');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Vocabulary CRUD validation
// ─────────────────────────────────────────────────────────────────────────────

describe('e2e statis: vocabulary CRUD validation', { concurrency: CONCURRENCY }, () => {
  test('/add, /edit, dan /rm menolak input tidak valid dengan pesan', async () => {
    const env = makeEnv('crud-errors');

    const { envelope } = await runScript(env, [
      '/edit 1 1 baru | baru',
      '/rm 1 1',
      '/add 2 tanpa pemisah',
      '/add x a | b',
      '/rm 2 99',
    ]);

    for (const step of envelope.steps) {
      assert.equal(step.ok, false, `${step.input} seharusnya ditolak`);
      assert.equal(step.error?.kind, 'usage', `${step.input}: ${JSON.stringify(step.error)}`);
      assert.ok(step.error?.message, `${step.input}: pesan galat kosong`);
    }
  });

  test('/words dengan lesson yang tidak ada mengembalikan view not found', async () => {
    const env = makeEnv('crud-missing-lesson');
    const { envelope } = await runScript(env, ['/words 99']);
    const step = envelope.steps[0];
    assert.ok(hasPayload(step), '/words 99 tidak boleh kosong');
    assert.equal(step.view?.found, false);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Export / import progress
// ─────────────────────────────────────────────────────────────────────────────

describe('e2e statis: export progress', { concurrency: CONCURRENCY }, () => {
  test('/export menulis manifest JSON dan word statistics CSV', async () => {
    const env = makeEnv('export');
    const exp = join(env.tmp, 'exp');
    await runScript(env, [WRONG_QUIZ, '/build n-wa-n-desu 2 --auto correct', `/export ${exp}`]);
    const manifest = JSON.parse(readFileSync(join(exp, 'manifest.json'), 'utf8'));
    assert.ok(Object.keys(manifest).length > 0, 'manifest.json kosong');
    assert.ok(
      readFileSync(join(exp, 'word-stats.csv'), 'utf8').trim().split('\n').length >= 5,
      'word-stats.csv harus berisi header + 4 baris',
    );
  });
});

describe('e2e statis: import progress roundtrip', { concurrency: CONCURRENCY }, () => {
  test('reset lalu import mengembalikan statistik kata dan grammar', async () => {
    const env = makeEnv('roundtrip');
    const exp = join(env.tmp, 'exp');

    const { envelope } = await runScript(env, [
      WRONG_QUIZ,
      '/build n-wa-n-desu 2 --auto correct',
      '/stats',
      '/gstats',
      `/export ${exp}`,
      '/reset-stats',
      '/stats',
      `/import-progress ${exp}`,
      `/import-progress ${exp}`,
      '/stats',
      '/gstats',
    ]);

    const steps = envelope.steps;

    for (const step of steps) {
      assert.equal(step.ok, true, `${step.input}: ${JSON.stringify(step.error)}`);
    }

    assert.equal((steps[6].view as { totals: { answers: number } }).totals.answers, 0);

    assert.deepEqual(
      (steps[9].view as { totals: unknown }).totals,
      (steps[2].view as { totals: unknown }).totals,
      'statistik kata harus kembali sama',
    );

    assert.deepEqual(
      (steps[10].view as { patterns: unknown }).patterns,
      (steps[3].view as { patterns: unknown }).patterns,
      'statistik grammar harus kembali sama (import ulang aman/idempoten)',
    );
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Backup / restore
// ─────────────────────────────────────────────────────────────────────────────

describe('e2e statis: backup', { concurrency: CONCURRENCY }, () => {
  test('/backup membuat file backup setelah quiz', async () => {
    const env = makeEnv('backup');
    const bak = join(env.tmp, 'bak');
    const { envelope } = await runScript(env, ['/quiz 1 -n 2 --auto correct', `/backup ${bak}`]);
    for (const step of envelope.steps) {
      assert.equal(step.ok, true, `${step.input}: ${JSON.stringify(step.error)}`);
    }
    assert.ok(readdirSync(bak).length > 0, 'backup tidak menghasilkan file');
  });
});

describe('e2e statis: restore', { concurrency: CONCURRENCY }, () => {
  test('/restore memulihkan DB ke kondisi backup', async () => {
    const env = makeEnv('backup-restore');
    const bak = join(env.tmp, 'bak');
    await runScript(env, ['/quiz 1 -n 2 --auto correct', `/backup ${bak}`]);
    const file = join(bak, readdirSync(bak)[0]);
    const { envelope } = await runScript(env, [
      '/history',
      '/quiz 1 -n 3 --auto wrong',
      '/history',
      `/restore ${file}`,
      '/history',
    ]);
    const counts = [0, 2, 4].map((index) => (envelope.steps[index].view?.sessions as unknown[]).length);
    assert.deepEqual(counts, [1, 2, 1], `riwayat sesi sebelum/sesudah quiz/setelah restore: ${counts}`);
    assert.equal(envelope.steps[3].ok, true, JSON.stringify(envelope.steps[3].error));
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Data directory dan import deck
// ─────────────────────────────────────────────────────────────────────────────

describe('e2e statis: data directory', { concurrency: CONCURRENCY }, () => {
  test('/data mengganti deck aktif dan memperbarui lessons, words, dashboard', async () => {
    const env = makeEnv('decks');
    const extra = join(env.tmp, 'extra');

    mkdirSync(extra, { recursive: true });
    writeFileSync(join(extra, 'kosakata.csv'), EXTRA_CSV);

    const { envelope } = await runScript(env, [
      `/data ${extra}`,
      '/lessons',
      '/words 1',
      'dashboard',
      `/set dataDir ${env.deck}`,
      '/lessons',
      `/import ${extra}`,
      '/words all',
    ]);

    const steps = envelope.steps;

    for (const step of steps) {
      assert.equal(step.ok, true, `${step.input}: ${JSON.stringify(step.error)}`);
    }

    assert.match(steps[1].logs.join('\n'), /1 pelajaran, 2 kata/);
    assert.equal(steps[2].view?.count, 2);
    assert.equal(steps[3].view?.cardCount, 2);
    assert.match(steps[5].logs.join('\n'), /1 pelajaran,.* kata/);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Words views
// ─────────────────────────────────────────────────────────────────────────────

describe('e2e statis: words summary', { concurrency: CONCURRENCY }, () => {
  test('/words tanpa argumen menampilkan ringkasan pelajaran', async () => {
    const env = makeEnv('words-summary');
    const { envelope } = await runScript(env, [`/data ${env.deck}`, '/words'], { text: false });
    const step = envelope.steps[1];
    assert.equal(step.ok, true, JSON.stringify(step.error));
    assert.ok(step.view?.lessons !== undefined, 'view.lessons harus ada untuk ringkasan pelajaran');
    assert.equal(step.view?.lesson, null, 'lesson harus null untuk ringkasan');
  });
});

describe('e2e statis: words all', { concurrency: CONCURRENCY }, () => {
  test('/words all menampilkan semua kata dari semua pelajaran', async () => {
    const env = makeEnv('words-all');
    const { envelope } = await runScript(env, [`/data ${env.deck}`, '/words all'], { text: false });
    const step = envelope.steps[1];
    assert.equal(step.ok, true, JSON.stringify(step.error));
    assert.ok(step.view?.count !== undefined, 'view.count harus ada');
    assert.ok(step.view?.count > 0, 'harus ada kata yang ditampilkan');

    assert.equal(step.view?.count, FIXTURE_WORDS, `harus menampilkan ${FIXTURE_WORDS} kata`);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Cross-process persistence
// ─────────────────────────────────────────────────────────────────────────────

describe('e2e statis: persistensi antar-proses', { concurrency: CONCURRENCY }, () => {
  test('state tersimpan melalui --home bersama', async () => {
    const env = makeEnv('persist');
    const quiz = await env.cli(['quiz', '1', '-n', '3', '--auto', 'wrong', '--json']);
    assert.equal(quiz.code, 0, quiz.stderr);
    const stats = parseEnvelope(await env.cli(['stats', '--json']), 'stats').steps[0];
    assert.equal((stats.view as { totals: { answers: number } }).totals.answers, 3);
    const weak = parseEnvelope(await env.cli(['weak', '--json']), 'weak').steps[0];
    assert.equal((weak.view as { words: unknown[] }).words.length, 3);
  });

  test('settings tersimpan antar-proses tetapi --fresh menggunakan DB baru', async () => {
    const env = makeEnv('persist-settings');
    const set = await env.cli(['set', 'mode', 'flash', '--json']);
    assert.equal(set.code, 0, set.stderr);
    const settings = parseEnvelope(await env.cli(['settings', '--json']), 'settings').steps[0];
    assert.equal((settings.view as { settings: { mode: string } }).settings.mode, 'flash');
    const fresh = parseEnvelope(await cli(['stats', '--fresh', '--json', '--data', env.deck]), 'fresh').steps[0];
    assert.equal((fresh.view as { totals: { answers: number } }).totals.answers, 0, '--fresh harus DB baru');
  });
});
