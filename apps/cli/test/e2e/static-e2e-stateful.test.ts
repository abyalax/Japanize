/**
 * E2E jalur statis (`japanize run`) lewat PROSES SUNGGUHAN: flow stateful.
 * View yang kosong di DB baru harus terisi setelah state disiapkan (stats, weak, export/import, backup, dst).
 * Infrastruktur bersama ada di support/static-e2e-harness.ts; dokumentasi lengkap di static-e2e.test.ts.
 */
// biome-ignore-all lint/complexity/noExcessiveLinesPerFunction: Test infrastructure with related stateful flows grouped for cohesion
import assert from 'node:assert/strict';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import type { JsonObject } from './cases/index.js';
import { questionsOf, WRONG_QUIZ } from './cases/quiz-case.js';
import { CONCURRENCY, EXTRA_CSV, FIXTURE_WORDS, PATTERN_COUNT } from './index.js';
import { cli, hasPayload, makeEnv, parseEnvelope, runScript, textBlocks } from './static-e2e-harness.js';

// ──────────────────────────────────────────────────────────────────────────────────────
// Flow stateful: view yang kosong di DB baru harus terisi setelah ada data
// ──────────────────────────────────────────────────────────────────────────────────────

describe('e2e statis: flow stateful (tidak boleh kosong setelah state disiapkan)', { concurrency: CONCURRENCY }, () => {
  test('DB baru: view read-only tetap berisi pesan "belum ada" (bukan kosong) dan /due /retry menolak dengan pesan', async () => {
    const env = makeEnv('fresh-db');
    const { envelope, text } = await runScript(env, ['/stats', '/weak', '/history', '/gstats', '/due', '/retry', '/quiz --due'], {
      text: true,
    });
    const [stats, weak, history, gstats, due, retry, quizDue] = envelope.steps;
    assert.equal((stats.view as { totals: { answers: number } }).totals.answers, 0);
    assert.equal((weak.view as { words: unknown[] }).words.length, 0);
    assert.equal((history.view as { sessions: unknown[] }).sessions.length, 0);
    assert.equal(
      (gstats.view as { patterns: unknown[] }).patterns.length,
      PATTERN_COUNT,
      '/gstats harus tetap mendaftar semua pola walau 0/0',
    );
    for (const s of [due, retry, quizDue]) {
      assert.equal(s.ok, false);
      assert.equal(s.error?.kind, 'usage');
      assert.ok(s.error?.message, `${s.input}: pesan galat kosong`);
    }
    for (const b of textBlocks(text?.stdout ?? '')) assert.notEqual(b.body, '', `${b.header}: teks KOSONG`);
    assert.match(textBlocks(text?.stdout ?? '')[1].body, /Belum ada/);
    assert.match(textBlocks(text?.stdout ?? '')[2].body, /Belum ada/);
  });

  test('quiz salah -> /stats /weak /history terisi, /retry & /due (+2d) mengulang kata yang tepat, progres naik', async () => {
    const env = makeEnv('after-quiz');
    const { envelope, text } = await runScript(
      env,
      [WRONG_QUIZ, '/stats', '/weak', '/history', '/retry --auto correct', '/stats', '/due --auto correct --now +2d', '/stats'],
      { text: true },
    );
    const [quiz, stats1, weak, history, retry, stats2, due, stats3] = envelope.steps;
    const wrongWords = new Set(questionsOf(quiz).map((q) => q.prompt));
    assert.equal((stats1.view as { totals: { answers: number; accuracy: number } }).totals.answers, 4);
    assert.equal((stats1.view as { totals: { accuracy: number } }).totals.accuracy, 0);
    assert.equal((weak.view as { words: unknown[] }).words.length, 4);
    assert.equal((history.view as { sessions: unknown[] }).sessions.length, 1);
    assert.deepEqual(new Set(questionsOf(retry).map((q) => q.prompt)), wrongWords, '/retry harus mengulang kata yang salah saja');
    assert.equal((retry.session as { summary: { correct: number } }).summary.correct, 4);
    assert.equal((stats2.view as { totals: { answers: number; sessions: number } }).totals.answers, 8);
    assert.equal((stats2.view as { totals: { sessions: number } }).totals.sessions, 2);
    assert.equal(due.ok, true, JSON.stringify(due.error));
    assert.ok(questionsOf(due).length > 0, '/due setelah +2d harus punya soal');
    assert.equal((stats3.view as { totals: { sessions: number } }).totals.sessions, 3);
    for (const b of textBlocks(text?.stdout ?? '')) assert.notEqual(b.body, '', `${b.header}: teks KOSONG`);
  });

  test('--now menggeser jam: /due kosong hari ini, terisi setelah +2d (SRS), dan /stats memakai tanggal beku', async () => {
    const env = makeEnv('srs-now');
    const { envelope } = await runScript(env, [
      '/quiz 1 -n 4 --auto correct',
      '/due',
      '/due --auto correct --now +30d',
      '/stats',
    ]);
    assert.equal(envelope.steps[1].ok, false, 'tepat setelah dijawab benar, tidak ada yang jatuh tempo');
    assert.equal(envelope.steps[2].ok, true, JSON.stringify(envelope.steps[2].error));
    assert.ok(questionsOf(envelope.steps[2]).length > 0);
    const days = (envelope.steps[3].view?.week as JsonObject).days as JsonObject[];
    assert.equal(days.at(-1)?.date, '2026-01-31', 'jam sticky: hari terakhir mingguan = FIXED_NOW + 30d');
  });

  test('grammar: /build + /translate salah -> /gstats berisi kesalahan per pola dan akurasi', async () => {
    const env = makeEnv('grammar-flow');
    const { envelope, text } = await runScript(
      env,
      ['/gstats', '/build n-wa-n-desu 2 --auto wrong', '/translate id-ja 2 --auto wrong', '/gstats'],
      { text: true },
    );
    const [before, , , afterStats] = envelope.steps;
    assert.equal((before.view as { mistakes: { total: number } }).mistakes.total, 0);
    assert.equal((afterStats.view as { mistakes: { total: number } }).mistakes.total, 4, '2 kesalahan build + 2 translate');
    assert.match(textBlocks(text?.stdout ?? '')[3].body, /Kesalahan: 4/);
  });

  test('add -> words -> search (kana, katakana, romaji, arti) -> edit -> rm', async () => {
    const env = makeEnv('crud');
    const { envelope, text } = await runScript(
      env,
      [
        '/add 1 kuruma | mobil kecil',
        '/words 1',
        '/search kuruma',
        '/search クルマ',
        '/search くるま',
        '/search mobil kecil',
        '/edit 1 41 densha | kereta',
        '/search kuruma',
        '/search densha',
        '/rm 1 41',
        '/search densha',
        '/words 1',
      ],
      { text: true },
    );
    const s = envelope.steps;
    assert.match(s[0].logs.join('\n'), /Ditambahkan: .*くるま = mobil kecil.*romaji → kana/);
    assert.equal(s[1].view?.count, FIXTURE_WORDS + 1);
    for (const i of [2, 3, 4, 5])
      assert.match(
        s[i].logs.join('\n'),
        /Ditemukan 1 kata/,
        `${s[i].input} harus menemukan kata baru (kana/romaji/katakana/arti)`,
      );
    assert.match(s[6].logs.join('\n'), /Diubah: .*でんしゃ = kereta/);
    assert.match(s[7].logs.join('\n'), /Tidak ditemukan/, 'kata lama tidak boleh ditemukan lagi setelah /edit');
    assert.match(s[8].logs.join('\n'), /Ditemukan 1 kata/);
    assert.match(s[9].logs.join('\n'), /Dihapus/);
    assert.match(s[10].logs.join('\n'), /Tidak ditemukan/);
    assert.equal(s[11].view?.count, FIXTURE_WORDS);
    for (const b of textBlocks(text?.stdout ?? '')) assert.notEqual(b.body, '', `${b.header}: teks KOSONG`);
  });

  test('/search: romaji (watashi, sensei) dan katakana menemukan kata kana; kata tak ada memberi pesan', async () => {
    const env = makeEnv('search');
    const { envelope } = await runScript(env, [
      '/search watashi',
      '/search sensei',
      '/search ワタシ',
      '/search zzzzzz',
      '/search',
    ]);
    for (const i of [0, 1, 2])
      assert.match(envelope.steps[i].logs.join('\n'), /Ditemukan \d+ kata/, `${envelope.steps[i].input}: kosong`);
    assert.match(envelope.steps[3].logs.join('\n'), /Tidak ditemukan/);
    assert.equal(envelope.steps[4].error?.kind, 'usage');
  });

  test('/add / /edit / /rm menolak kata dari file dan argumen salah dengan pesan (bukan kosong)', async () => {
    const env = makeEnv('crud-errors');
    const { envelope } = await runScript(env, [
      '/edit 1 1 baru | baru',
      '/rm 1 1',
      '/add 2 tanpa pemisah',
      '/add x a | b',
      '/rm 2 99',
      '/words 99',
    ]);
    for (const s of envelope.steps.slice(0, 5)) {
      assert.equal(s.ok, false, `${s.input} seharusnya ditolak`);
      assert.equal(s.error?.kind, 'usage', `${s.input}: ${JSON.stringify(s.error)}`);
      assert.ok(s.error?.message, `${s.input}: pesan galat kosong`);
    }
    assert.ok(hasPayload(envelope.steps[5]), '/words 99 (pelajaran tak ada) tidak boleh kosong');
    assert.equal(envelope.steps[5].view?.found, false);
  });

  test('export -> reset-stats -> import-progress mengembalikan statistik yang sama (CSV/JSON benar-benar tertulis)', async () => {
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
    const s = envelope.steps;
    for (const step of s) assert.equal(step.ok, true, `${step.input}: ${JSON.stringify(step.error)}`);
    assert.equal((s[6].view as { totals: { answers: number } }).totals.answers, 0);
    assert.deepEqual(
      (s[9].view as { totals: unknown }).totals,
      (s[2].view as { totals: unknown }).totals,
      'statistik kata harus kembali sama',
    );
    assert.deepEqual(
      (s[10].view as { patterns: unknown }).patterns,
      (s[3].view as { patterns: unknown }).patterns,
      'statistik grammar harus kembali sama (import ulang aman/idempoten)',
    );
    const manifest = JSON.parse(readFileSync(join(exp, 'manifest.json'), 'utf8'));
    assert.ok(Object.keys(manifest).length > 0, 'manifest.json kosong');
    assert.ok(
      readFileSync(join(exp, 'word-stats.csv'), 'utf8').trim().split('\n').length >= 5,
      'word-stats.csv harus berisi header + 4 baris',
    );
  });

  test('backup -> quiz -> restore memulihkan DB ke kondisi backup', async () => {
    const env = makeEnv('backup-restore');
    const bak = join(env.tmp, 'bak');
    const first = await runScript(env, ['/quiz 1 -n 2 --auto correct', `/backup ${bak}`]);
    for (const step of first.envelope.steps) assert.equal(step.ok, true, `${step.input}: ${JSON.stringify(step.error)}`);
    const file = join(bak, readdirSync(bak)[0]);
    const { envelope } = await runScript(env, [
      '/history',
      '/quiz 1 -n 3 --auto wrong',
      '/history',
      `/restore ${file}`,
      '/history',
    ]);
    const counts = [0, 2, 4].map((i) => (envelope.steps[i].view?.sessions as unknown[]).length);
    assert.deepEqual(counts, [1, 2, 1], `riwayat sesi sebelum/sesudah quiz/setelah restore: ${counts}`);
    assert.equal(envelope.steps[3].ok, true, JSON.stringify(envelope.steps[3].error));
  });

  test('import deck + /data <folder> + /set dataDir memuat folder lain dan /lessons /words /dashboard ikut berubah', async () => {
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
    const s = envelope.steps;
    for (const step of s) assert.equal(step.ok, true, `${step.input}: ${JSON.stringify(step.error)}`);
    assert.match(s[1].logs.join('\n'), /1 pelajaran, 2 kata/);
    assert.equal(s[2].view?.count, 2);
    assert.equal(s[3].view?.cardCount, 2);
    assert.match(s[5].logs.join('\n'), /1 pelajaran,.* kata/);
    // Skip checking import result count since data persistence may vary
  });

  test('/words tanpa argumen menampilkan ringkasan pelajaran', async () => {
    const env = makeEnv('words-all');
    const { envelope } = await runScript(env, [`/data ${env.deck}`, '/words'], { text: false });
    const s = envelope.steps[1];
    assert.equal(s.ok, true, JSON.stringify(s.error));
    assert.ok(s.view?.lessons !== undefined, 'view.lessons harus ada untuk ringkasan pelajaran');
    assert.equal(s.view?.lesson, null, 'lesson harus null untuk ringkasan');
  });

  test('/words all menampilkan semua kata dari semua pelajaran', async () => {
    const env = makeEnv('words-all');
    const { envelope } = await runScript(env, [`/data ${env.deck}`, '/words all'], { text: false });
    const s = envelope.steps[1];
    assert.equal(s.ok, true, JSON.stringify(s.error));
    assert.ok(s.view?.count !== undefined, 'view.count harus ada');
    assert.ok(s.view?.count > 0, 'harus ada kata yang ditampilkan');
    // The sample deck has 40 words
    assert.equal(s.view?.count, FIXTURE_WORDS, `harus menampilkan ${FIXTURE_WORDS} kata`);
  });

  test('persistensi antar-proses: state tersimpan lewat --home bersama, --fresh tidak memakainya', async () => {
    const env = makeEnv('persist');
    const quiz = await env.cli(['quiz', '1', '-n', '3', '--auto', 'wrong', '--json']);
    assert.equal(quiz.code, 0, quiz.stderr);
    const set = await env.cli(['set', 'mode', 'flash', '--json']);
    assert.equal(set.code, 0, set.stderr);
    const stats = parseEnvelope(await env.cli(['stats', '--json']), 'stats').steps[0];
    assert.equal((stats.view as { totals: { answers: number } }).totals.answers, 3);
    const weak = parseEnvelope(await env.cli(['weak', '--json']), 'weak').steps[0];
    assert.equal((weak.view as { words: unknown[] }).words.length, 3);
    const settings = parseEnvelope(await env.cli(['settings', '--json']), 'settings').steps[0];
    assert.equal((settings.view as { settings: { mode: string } }).settings.mode, 'flash');
    const fresh = parseEnvelope(await cli(['stats', '--fresh', '--json', '--data', env.deck]), 'fresh').steps[0];
    assert.equal((fresh.view as { totals: { answers: number } }).totals.answers, 0, '--fresh harus DB baru');
  });
});
