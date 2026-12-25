/**
 * Tabel kasus E2E statis: satu kasus per node registry, dengan state yang disiapkan dan ekspektasi
 * (JSON + teks). Command baru tanpa kasus akan menggagalkan test "cakupan registry".
 */
/** biome-ignore-all lint/complexity/noExcessiveLinesPerFunction: <> */
import assert from 'node:assert/strict';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  deckDir,
  type Env,
  EXTRA_CSV,
  FIXTURE_WORDS,
  type Json,
  PATTERN_COUNT,
  type Step,
  type StepJson,
} from './static-e2e-harness.js';

export const WRONG_QUIZ = '/quiz 1 -n 4 --auto wrong';

export interface Built {
  /** langkah penyiapan state (harus sukses), jalan di proses yang sama dengan langkah uji */
  setup?: Step[];
  /** langkah yang diuji (langkah terakhir sebelum `after`) */
  run: Step;
  /** langkah pemeriksaan sesudahnya (mis. /stats untuk memastikan efeknya tersimpan) */
  after?: Step[];
}

export interface Expect {
  /** default true; false = langkah uji harus gagal dengan `error` */
  ok?: boolean;
  error?: 'usage' | 'unknown-command';
  screen?: string | null;
  view?: string;
  session?: 'quiz' | 'build' | 'translate';
  status?: string;
  /** dicocokkan ke logs.join("\n") */
  log?: RegExp;
  /** hanya command ini yang boleh tanpa keluaran sama sekali */
  empty?: true;
  /** pemeriksaan tambahan: langkah uji, hasil langkah `after`, env kasus */
  check?: (step: StepJson, after: StepJson[], env: Env) => void;
}

export interface Case {
  /** path persis di registry, mis. "set dataDir" */
  path: string;
  build: (env: Env) => Built | Promise<Built>;
  expect: Expect;
}

export const settingKeys = [
  ['dataDir', () => deckDir, (s: Json) => s.dataDir === deckDir],
  ['direction', () => 'ja-id', (s: Json) => s.direction === 'ja-id'],
  ['lessons', () => '1-2', (s: Json) => s.lessons === '1,2'],
  ['mode', () => 'choice', (s: Json) => s.mode === 'choice'],
  ['count', () => '5', (s: Json) => s.count === 5],
  ['shuffle', () => 'off', (s: Json) => s.shuffle === false],
  ['typo', () => 'off', (s: Json) => s.typo === false],
  ['hints', () => 'off', (s: Json) => s.hints === false],
  ['strict', () => 'off', (s: Json) => s.strict === false],
  ['choices', () => '3', (s: Json) => s.choices === 3],
  ['timer', () => 'off', (s: Json) => s.timer === false],
  ['sound', () => 'off', (s: Json) => s.sound === false],
  ['audio', () => 'off', (s: Json) => s.audio === false],
  ['theme', () => 'colorize', (s: Json) => s.theme === 'colorize'],
  ['hideRomaji', () => 'on', (s: Json) => s.hideRomaji === true],
] as const;

export const outsideQuiz = (path: string): Case => ({
  path,
  build: () => ({ run: `/${path}` }),
  expect: {
    ok: false,
    error: 'usage',
    log: undefined,
    check: (s) => assert.match(s.error?.message ?? '', /saat quiz sedang berjalan/),
  },
});

export const outsideBuild = (sub: string): Case => ({
  path: `build ${sub}`,
  build: () => ({ run: `/build ${sub}` }),
  expect: { ok: false, error: 'usage', check: (s) => assert.match(s.error?.message ?? '', /sesi \/build sedang berjalan/) },
});

/** Every item of the finished session is graded correct, and there are exactly `count` of them. */
function expectCorrectItems(step: StepJson, count: number): void {
  const items = step.session?.items as Json[];
  assert.equal(items.length, count);
  for (const item of items) assert.equal(item.grade?.verdict, 'correct');
}

export const questionsOf = (s: StepJson): Json[] => (s.session?.questions as Json[]) ?? [];
export const resultsOf = (s: StepJson): Json[] => (s.session?.results as Json[]) ?? [];

export const CASES: Case[] = [
  // ── Quiz ──
  {
    path: 'quiz',
    build: () => ({ run: '/quiz 1 -n 3 --auto correct' }),
    expect: {
      session: 'quiz',
      status: 'finished',
      screen: 'quiz',
      check: (s) => {
        assert.equal(questionsOf(s).length, 3);
        assert.equal(s.session?.summary.correct, 3);
        assert.ok(Number(s.session?.recordedSessionId) >= 1, 'sesi quiz harus tersimpan (recordedSessionId)');
      },
    },
  },
  {
    path: 'retry',
    build: () => ({ setup: [WRONG_QUIZ], run: '/retry --auto correct' }),
    expect: {
      session: 'quiz',
      status: 'finished',
      check: (s) => {
        assert.equal(questionsOf(s).length, 4, '/retry harus mengulang 4 kata yang salah');
        assert.equal(s.session?.summary.correct, 4);
      },
    },
  },
  {
    path: 'due',
    build: () => ({ setup: [WRONG_QUIZ], run: '/due -n 3 --auto correct --now +2d' }),
    expect: { session: 'quiz', status: 'finished', check: (s) => assert.ok(questionsOf(s).length > 0, '/due harus memuat soal') },
  },
  outsideQuiz('hint'),
  outsideQuiz('skip'),
  outsideQuiz('stop'),
  outsideQuiz('pause'),
  outsideQuiz('resume'),

  // ── Grammar ──
  {
    path: 'build',
    build: () => ({ run: '/build n-wa-n-desu 2 --auto correct' }),
    expect: {
      session: 'build',
      status: 'finished',
      screen: 'build',
      check: (s) => expectCorrectItems(s, 2),
    },
  },
  outsideBuild('hint'),
  outsideBuild('skip'),
  outsideBuild('undo'),
  outsideBuild('clear'),
  {
    path: 'translate',
    build: () => ({ run: '/translate id-ja 2 --auto correct' }),
    expect: {
      session: 'translate',
      status: 'finished',
      check: (s) => expectCorrectItems(s, 2),
    },
  },
  {
    path: 'gstats',
    build: () => ({ setup: ['/build n-wa-n-desu 2 --auto wrong'], run: '/gstats' }),
    expect: {
      view: 'gstats',
      screen: 'gstats',
      check: (s) => {
        assert.equal((s.view?.patterns as Json[]).length, PATTERN_COUNT);
        assert.equal(s.view?.mistakes.total, 2, '/gstats harus mencatat 2 kesalahan setelah /build yang salah');
        assert.equal((s.view?.recent as unknown[]).length, 2);
        const row = (s.view?.patterns as Json[]).find((p) => p.patternId === 'n-wa-n-desu');
        assert.deepEqual([row?.seen, row?.correct, row?.accuracy], [2, 0, 0]);
      },
    },
  },
  {
    path: 'patterns',
    build: () => ({ run: '/patterns' }),
    expect: { view: 'patterns', screen: 'patterns', check: (s) => assert.equal(s.view?.count, PATTERN_COUNT) },
  },
  {
    path: 'kalimat',
    build: () => ({ run: '/kalimat 3 2' }),
    expect: {
      view: 'pola',
      check: (s) => {
        const exercises = s.view?.exercises as Json[];
        assert.equal(exercises.length, 2);
        for (const ex of exercises) assert.equal(ex.pola, 3);
      },
    },
  },

  // ── Belajar (onboarding) ──
  { path: 'learn', build: () => ({ run: '/learn' }), expect: { view: 'learn', screen: 'learn' } },
  { path: 'path', build: () => ({ run: '/path' }), expect: { view: 'path', screen: 'learn' } },
  { path: 'welcome', build: () => ({ run: '/welcome' }), expect: { view: 'welcome', screen: 'learn' } },
  { path: 'level', build: () => ({ run: '/level N5' }), expect: { view: 'level', screen: 'learn', log: /Level awal: N5/ } },

  // ── Pengaturan ──
  { path: 'count', build: () => ({ run: '/count' }), expect: { log: /Jumlah soal saat ini: semua/ } },
  { path: 'direction', build: () => ({ run: '/direction' }), expect: { log: /Arah saat ini/ } },
  { path: 'mode', build: () => ({ run: '/mode' }), expect: { log: /Mode saat ini/ } },
  {
    path: 'set',
    build: () => ({ run: '/set' }),
    expect: { ok: false, error: 'usage', check: (s) => assert.match(JSON.stringify(s.error), /dataDir/) },
  },
  ...settingKeys.map(
    ([key, value, persisted]): Case => ({
      path: `set ${key}`,
      build: () => ({ run: `/set ${key} ${value()}`, after: ['/settings'] }),
      expect: {
        log: /diubah/,
        check: (_s, after) => {
          assert.ok(
            persisted(after[0].view?.settings),
            `/set ${key} harus tersimpan dan muncul di /settings: ${JSON.stringify(after[0].view?.settings)}`,
          );
        },
      },
    }),
  ),
  {
    path: 'settings',
    build: () => ({ run: '/settings' }),
    expect: {
      view: 'settings',
      screen: 'settings',
      check: (s) => {
        const keys = Object.keys(s.view?.settings ?? {});
        for (const [key] of settingKeys) assert.ok(keys.includes(key), `/settings harus memuat ${key}`);
      },
    },
  },
  {
    path: 'switch',
    build: () => ({ run: '/switch', after: ['/direction'] }),
    expect: { log: /Arah diubah/, check: (_s, after) => assert.match(after[0].logs.join('\n'), /Jepang → Indonesia|ja-id/) },
  },

  // ── Pengaturan tema (subperintah /set theme <nilai>) ──
  ...(['default', 'colorize', 'agentic'] as const).map(
    (theme): Case => ({
      path: `set theme ${theme}`,
      build: () => ({ run: `/set theme ${theme}`, after: ['/settings'] }),
      expect: {
        log: /diubah/,
        check: (_s, after) => assert.equal((after[0].view?.settings as Json | undefined)?.theme, theme),
      },
    }),
  ),

  // ── Preview: fitur di navigasi yang belum diimplementasi ──
  { path: 'kana', build: () => ({ run: '/kana' }), expect: { log: /Tabel kana dibuka/ } },
  { path: 'kanaquiz', build: () => ({ run: '/kanaquiz' }), expect: { log: /Kuis kana dibuka/ } },
  { path: 'kanji', build: () => ({ run: '/kanji' }), expect: { log: /belum diimplementasi.*segera hadir/ } },
  { path: 'review', build: () => ({ run: '/review' }), expect: { log: /belum diimplementasi.*segera hadir/ } },
  { path: 'sentences', build: () => ({ run: '/sentences' }), expect: { log: /belum diimplementasi.*segera hadir/ } },

  // ── Data ──
  {
    path: 'add',
    build: () => ({ run: '/add 2 kuruma | mobil kecil', after: ['/words 2'] }),
    expect: {
      log: /Ditambahkan/,
      check: (_s, after) => {
        assert.equal(after[0].view?.count, 7);
        assert.match(JSON.stringify(after[0].view?.words), /mobil kecil/);
      },
    },
  },
  { path: 'check', build: () => ({ run: '/check' }), expect: { log: /Sinkronisasi data OK/ } },
  { path: 'data', build: () => ({ run: '/data' }), expect: { log: /Folder data: .+/ } },
  {
    path: 'edit',
    build: () => ({ setup: ['/add 2 kuruma | mobil kecil'], run: '/edit 2 7 densha | kereta', after: ['/words 2'] }),
    expect: {
      log: /Diubah/,
      check: (_s, after) => {
        assert.match(JSON.stringify(after[0].view?.words), /kereta/);
        assert.doesNotMatch(JSON.stringify(after[0].view?.words), /mobil kecil/);
      },
    },
  },
  {
    path: 'import',
    build: (env) => {
      const extra = join(env.tmp, 'extra');
      mkdirSync(extra, { recursive: true });
      writeFileSync(join(extra, 'kosakata.csv'), EXTRA_CSV);
      return { run: `/import ${extra}`, after: ['/words 7'] };
    },
    expect: {
      log: /Diimpor: 2 kata/,
      check: (_s, after) => assert.equal(after[0].view?.count, 2, 'kata hasil /import harus muncul di /words 7'),
    },
  },
  {
    path: 'lessons',
    build: () => ({ run: '/lessons' }),
    expect: { log: new RegExp(`2 pelajaran, ${FIXTURE_WORDS} kata`) },
  },
  { path: 'reload', build: () => ({ run: '/reload' }), expect: { log: /dimuat ulang/ } },
  {
    path: 'rm',
    build: () => ({ setup: ['/add 2 kuruma | mobil kecil'], run: '/rm 2 7', after: ['/words 2'] }),
    expect: { log: /Dihapus/, check: (_s, after) => assert.equal(after[0].view?.count, 6) },
  },
  {
    path: 'search',
    build: () => ({ run: '/search saya' }),
    expect: { log: /Ditemukan 1 kata.*\n.*わたし = saya/ },
  },
  {
    path: 'words',
    build: () => ({ run: '/words' }),
    expect: {
      view: 'words',
      screen: 'words',
      check: (s) => {
        assert.equal(s.view?.totalWords, FIXTURE_WORDS);
        assert.equal((s.view?.lessons as unknown[]).length, 2);
      },
    },
  },

  // ── Backup ──
  {
    path: 'backup',
    build: (env) => ({ setup: [WRONG_QUIZ], run: `/backup ${join(env.tmp, 'bak')}` }),
    expect: {
      log: /Database disalin ke: .+\.db/,
      check: (_s, _a, env) => {
        // >= 1: run teks memakai folder yang sama, jadi file backup bisa lebih dari satu.
        const files = readdirSync(join(env.tmp, 'bak'));
        assert.ok(files.length >= 1, 'file backup tidak ada');
        for (const file of files) assert.match(file, /^japanize-.+\.db$/);
      },
    },
  },
  {
    path: 'export',
    build: (env) => ({ setup: [WRONG_QUIZ, '/build n-wa-n-desu 1 --auto wrong'], run: `/export ${join(env.tmp, 'exp')}` }),
    expect: {
      log: /Diekspor ke .+: 4 statistik kata, 1 statistik grammar, 1 sesi quiz, 1 kesalahan grammar/,
      check: (_s, _a, env) => {
        const files = readdirSync(join(env.tmp, 'exp'));
        for (const name of ['manifest.json', 'word-stats.csv', 'grammar-stats.csv', 'quiz-sessions.json', 'settings.json']) {
          assert.ok(files.includes(name), `export harus menulis ${name} (ada: ${files.join(', ')})`);
        }
      },
    },
  },
  {
    path: 'import-progress',
    build: async (env) => {
      const exp = join(env.tmp, 'exp');
      return { setup: [WRONG_QUIZ, `/export ${exp}`, '/reset-stats'], run: `/import-progress ${exp}`, after: ['/stats'] };
    },
    expect: {
      log: /./,
      check: (_s, after) => assert.equal(after[0].view?.totals.answers, 4, 'progres harus kembali setelah /import-progress'),
    },
  },
  {
    path: 'restore',
    build: async (env) => {
      const bak = join(env.tmp, 'bak');
      const made = await env.cli(['backup', bak, '--json']);
      assert.equal(made.code, 0, made.stderr);
      const file = join(bak, readdirSync(bak)[0]);
      return { setup: [WRONG_QUIZ], run: `/restore ${file}`, after: ['/history'] };
    },
    expect: {
      log: /./,
      check: (_s, after) =>
        assert.equal(
          (after[0].view?.sessions as unknown[]).length,
          0,
          'setelah /restore riwayat harus kembali ke kondisi backup (kosong)',
        ),
    },
  },

  // ── Statistik ──
  {
    path: 'history',
    build: () => ({ setup: [WRONG_QUIZ], run: '/history' }),
    expect: { view: 'history', screen: 'history', check: (s) => assert.equal((s.view?.sessions as unknown[]).length, 1) },
  },
  {
    path: 'reset-stats',
    build: () => ({ setup: [WRONG_QUIZ], run: '/reset-stats', after: ['/stats'] }),
    expect: { log: /dihapus/, check: (_s, after) => assert.equal(after[0].view?.totals.answers, 0) },
  },
  {
    path: 'stats',
    build: () => ({ setup: [WRONG_QUIZ], run: '/stats' }),
    expect: {
      view: 'stats',
      screen: 'stats',
      check: (s) => {
        assert.equal(s.view?.totals.answers, 4);
        assert.equal(s.view?.totals.sessions, 1);
        assert.equal((s.view?.weak as unknown[]).length, 4);
        assert.equal((s.view?.sessions as unknown[]).length, 1);
      },
    },
  },
  {
    path: 'weak',
    build: () => ({ setup: [WRONG_QUIZ], run: '/weak' }),
    expect: { view: 'weak', screen: 'weak', check: (s) => assert.equal((s.view?.words as unknown[]).length, 4) },
  },

  // ── Sistem ──
  {
    path: 'clear',
    build: () => ({ run: '/clear' }),
    expect: { view: 'dashboard', screen: 'dashboard' },
  },
  {
    path: 'exit',
    build: () => ({ run: '/exit' }),
    // Satu-satunya command yang sah tanpa keluaran: sinyalnya ada di `exit: true` (+ kode keluar 0).
    expect: { empty: true, check: (s) => assert.equal(s.exit, true, '/exit harus menandai exit: true') },
  },
  {
    path: 'help',
    build: () => ({ run: '/help' }),
    expect: { view: 'help', screen: 'help', check: (s) => assert.ok((s.view?.commands as unknown[]).length > 50) },
  },
  { path: 'version', build: () => ({ run: '/version' }), expect: { log: /^japanize v\d+\.\d+\.\d+/ } },
  {
    path: 'dashboard',
    build: () => ({ run: 'dashboard' }),
    expect: {
      view: 'dashboard',
      screen: 'dashboard',
      check: (s) => {
        assert.equal(s.view?.cardCount, FIXTURE_WORDS);
        assert.equal(s.view?.lessonCount, 2);
        assert.equal(s.view?.deckError, null);
      },
    },
  },
];
