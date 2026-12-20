/**
 * E2E jalur statis (`japanize run`, lihat docs/static-cli.md) lewat PROSES SUNGGUHAN.
 *
 * Beda dengan static-run.test.ts (in-process, hanya memastikan tidak ada galat routing/internal),
 * test ini men-spawn `node --import tsx apps/cli/src/index.tsx run ...` persis seperti AI agent / CI,
 * lalu memeriksa stdout, stderr, dan kode keluar. Tujuan utamanya: tidak ada command yang diam-diam
 * menghasilkan output KOSONG.
 *
 * Definisi "kosong" yang dijaga di sini:
 *  - JSON : langkah target tidak punya `logs`, `view`, `session`, maupun `error`.
 *  - Teks : blok keluaran setelah baris "$ <perintah>" tidak berisi apa pun.
 *  - View/session yang strukturnya ada tetapi isinya kosong padahal state-nya sudah disiapkan
 *    (mis. /stats setelah quiz harus melaporkan jawaban, /weak harus memuat kata salah).
 *
 * Cakupan:
 *  1. Satu kasus per node registry (`--list --json`) dengan state yang disiapkan, JSON + teks.
 *     Command baru tanpa kasus akan menggagalkan test "cakupan".
 *  2. Alias, pola grammar, dan kombinasi quiz (mode x arah x pelajaran).
 *  3. Flow stateful: stats/weak/history/retry/due, export -> reset -> import-progress,
 *     backup -> restore, add/edit/rm/search, import deck, persistensi antar-proses (--home).
 *  4. Opsi runner (--seed, --now, --set, --bail, --compact, stdin, kode keluar).
 *
 * Log hasil tiap pemanggilan ditulis ke file lewat logger bawaan (`@japanize/shared`):
 * `logs/japanize-<tanggal>.log` (folder lain: env JAPANIZE_E2E_LOG_DIR). Berguna untuk melihat
 * command mana yang kosong tanpa menjalankan ulang test.
 */
/** biome-ignore-all lint/complexity/noExcessiveLinesPerFunction: <> */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createLogger, LogLevel } from '@japanize/shared';

// ──────────────────────────────────────────────────────────────────────────────────────
// Infrastruktur
// ──────────────────────────────────────────────────────────────────────────────────────

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '../../..');
const ENTRY = join(REPO, 'apps/cli/src/index.tsx');
const FIXED_NOW = '2026-01-01T00:00:00Z';
const SEED = 7;
const CONCURRENCY = Math.min(8, Math.max(2, availableParallelism()));
const TIMEOUT_MS = 120_000;

/** Deck fixture: 2 pelajaran x 6 kata (cukup untuk quiz pilihan ganda 4 opsi dan -n 4). */
const LESSON_FIXTURE_JSON = JSON.stringify(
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

const FIXTURE_CSV = [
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

const EXTRA_CSV = [
  'id,word,category,subcategory,arti,lesson,notes',
  'x1,くるま,noun,vehicle,mobil,7,',
  'x2,でんしゃ,noun,vehicle,kereta listrik,7,',
  '',
].join('\n');

const FIXTURE_WORDS = 12;
const PATTERN_COUNT = 15;

// biome-ignore lint/suspicious/noExplicitAny: <>
type Json = Record<string, any>;

interface Run {
  code: number;
  stdout: string;
  stderr: string;
}

interface StepJson {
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

interface Envelope {
  ok: boolean;
  exitCode: number;
  seed: number;
  home: string;
  dataDir: string | null;
  steps: StepJson[];
}

type Step = string | { command: string; answers?: string[] };

let workRoot = '';
let deckDir = '';
const logger = createLogger({
  enabled: true,
  level: LogLevel.DEBUG,
  logDir: process.env.JAPANIZE_E2E_LOG_DIR ?? join(REPO, 'logs'),
  logToFile: true,
  logToConsole: false,
});

/** Env anak proses yang hermetis: tidak ikut JAPANIZE_* milik mesin yang menjalankan test. */
function childEnv(extra: Record<string, string> = {}): NodeJS.ProcessEnv {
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

function cli(args: string[], opts: { input?: string; env?: Record<string, string> } = {}): Promise<Run> {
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

function parseEnvelope(run: Run, label: string): Envelope {
  try {
    return JSON.parse(run.stdout) as Envelope;
  } catch {
    throw new assert.AssertionError({
      message: `${label}: stdout bukan satu dokumen JSON (kode ${run.code}).\nstdout: ${run.stdout.slice(0, 400)}\nstderr: ${run.stderr.slice(0, 400)}`,
    });
  }
}

/** Blok teks tiap langkah: potong stdout pada baris "$ <perintah>". */
function textBlocks(stdout: string): Array<{ header: string; body: string }> {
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

const hasPayload = (step: StepJson): boolean =>
  step.logs.length > 0 || step.view !== null || step.session !== null || step.error !== null;

function stepText(step: Step): string {
  return typeof step === 'string' ? step : step.command;
}

/** Folder kerja per kasus: home DB terpisah, jadi kasus tidak saling mempengaruhi dan bisa paralel. */
function makeEnv(label: string) {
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
type Env = ReturnType<typeof makeEnv>;

function writeScript(env: Env, steps: Step[]): string {
  const file = join(env.tmp, `flow-${readdirSync(env.tmp).length}.json`);
  writeFileSync(file, JSON.stringify({ seed: SEED, now: FIXED_NOW, steps }));
  return file;
}

/** Jalankan beberapa langkah dalam SATU proses (state ikut). Mengembalikan envelope JSON + keluaran teks. */
async function runScript(env: Env, steps: Step[], opts: { text?: boolean } = {}) {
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

function logRun(label: string, mode: string, run: Run, extra: Json = {}): void {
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

// ──────────────────────────────────────────────────────────────────────────────────────
// Kasus per command
// ──────────────────────────────────────────────────────────────────────────────────────

const WRONG_QUIZ = '/quiz 1 -n 4 --auto wrong';

interface Built {
  /** langkah penyiapan state (harus sukses), jalan di proses yang sama dengan langkah uji */
  setup?: Step[];
  /** langkah yang diuji (langkah terakhir sebelum `after`) */
  run: Step;
  /** langkah pemeriksaan sesudahnya (mis. /stats untuk memastikan efeknya tersimpan) */
  after?: Step[];
}

interface Expect {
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

interface Case {
  /** path persis di registry, mis. "set dataDir" */
  path: string;
  build: (env: Env) => Built | Promise<Built>;
  expect: Expect;
}

const settingKeys = [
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
] as const;

const outsideQuiz = (path: string): Case => ({
  path,
  build: () => ({ run: `/${path}` }),
  expect: {
    ok: false,
    error: 'usage',
    log: undefined,
    check: (s) => assert.match(s.error?.message ?? '', /saat quiz sedang berjalan/),
  },
});

const outsideBuild = (sub: string): Case => ({
  path: `build ${sub}`,
  build: () => ({ run: `/build ${sub}` }),
  expect: { ok: false, error: 'usage', check: (s) => assert.match(s.error?.message ?? '', /sesi \/build sedang berjalan/) },
});

const questionsOf = (s: StepJson): Json[] => (s.session?.questions as Json[]) ?? [];
const resultsOf = (s: StepJson): Json[] => (s.session?.results as Json[]) ?? [];

const CASES: Case[] = [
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
      check: (s) => {
        const items = s.session?.items as Json[];
        assert.equal(items.length, 2);
        for (const item of items) assert.equal(item.grade?.verdict, 'correct');
      },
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
      check: (s) => {
        const items = s.session?.items as Json[];
        assert.equal(items.length, 2);
        for (const item of items) assert.equal(item.grade?.verdict, 'correct');
      },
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

/** Path yang dicakup test batch di bawah (bukan satu per satu di CASES). */
const BATCH_COVERED = new Set<string>();

function checkStep(c: Case, step: StepJson, after: StepJson[], env: Env): void {
  const ex = c.expect;
  const label = `/${c.path}`;
  const wantOk = ex.ok ?? true;

  assert.notEqual(step.error?.kind, 'internal', `${label}: galat internal -> ${step.error?.message}`);
  assert.notEqual(step.error?.kind, 'unknown-command', `${label}: tidak dikenali registry`);
  assert.equal(
    step.ok,
    wantOk,
    `${label}: ok=${step.ok}, error=${JSON.stringify(step.error)}, logs=${JSON.stringify(step.logs)}`,
  );
  if (ex.error) assert.equal(step.error?.kind, ex.error, `${label}: jenis galat`);
  if (!ex.empty) assert.ok(hasPayload(step), `${label}: KOSONG — tidak ada logs/view/session/error`);
  if (ex.screen !== undefined) assert.equal(step.screen, ex.screen, `${label}: screen`);
  if (ex.view) assert.equal(step.view?.kind, ex.view, `${label}: view.kind`);
  if (ex.session) assert.equal(step.session?.kind, ex.session, `${label}: session.kind`);
  if (ex.status) assert.equal(step.session?.status, ex.status, `${label}: session.status`);
  if (ex.log) assert.match(step.logs.join('\n'), ex.log, `${label}: logs`);
  ex.check?.(step, after, env);
}

describe('e2e statis: satu kasus per command (proses sungguhan, JSON + teks)', { concurrency: CONCURRENCY }, () => {
  for (const c of CASES) {
    test(`/${c.path}`, async () => {
      // ── JSON ──
      const env = makeEnv(c.path);
      const built = await c.build(env);
      const setup = built.setup ?? [];
      const steps: Step[] = [...setup, built.run, ...(built.after ?? [])];
      const { json, envelope, text } = await runScript(env, steps, { text: true });
      const idx = setup.length;
      const target = envelope.steps[idx];
      const after = envelope.steps.slice(idx + 1);
      logRun(`/${c.path}`, 'json', json, { ok: target?.ok, empty: target ? !hasPayload(target) : true });

      assert.equal(json.stderr, '', `/${c.path}: stderr harus kosong, ada: ${json.stderr.slice(0, 300)}`);
      assert.ok(target, `/${c.path}: langkah uji tidak ada di envelope (langkah sebelumnya gagal & --bail?)`);
      for (const [i, s] of envelope.steps.slice(0, idx).entries()) {
        assert.ok(s.ok, `penyiapan #${i + 1} (${s.input}) gagal: ${JSON.stringify(s.error)}`);
      }
      for (const s of after) assert.ok(s.ok, `pemeriksaan ${s.input} gagal: ${JSON.stringify(s.error)}`);
      checkStep(c, target, after, env);

      // Kode keluar: 0 bila semua langkah sukses, 1 bila ada yang gagal (langkah uji gagal dengan sengaja).
      const anyFailed = envelope.steps.some((s) => !s.ok);
      assert.equal(json.code, anyFailed ? 1 : 0, `/${c.path}: kode keluar`);
      assert.equal(envelope.exitCode, json.code);

      // ── Teks ──
      assert.ok(text, 'keluaran teks tidak ada');
      logRun(`/${c.path}`, 'text', text, { blocks: textBlocks(text.stdout).length });
      assert.equal(text.stderr, '', `/${c.path} (teks): stderr harus kosong`);
      const blocks = textBlocks(text.stdout);
      const block = blocks[idx];
      assert.ok(block, `/${c.path} (teks): blok keluaran langkah uji tidak ada:\n${text.stdout.slice(0, 300)}`);
      if (!c.expect.empty) {
        assert.notEqual(block.body, '', `/${c.path} (teks): KOSONG — hanya ada baris "$ ${block.header}"`);
        // Teks harus memuat pesan yang sama dengan JSON (bukan hanya sesuatu).
        // Nama file backup memuat cap waktu (beda tiap proses), jadi cap waktu dinormalisasi sebelum dibandingkan.
        const norm = (t: string) => t.replace(/\d{4}-\d{2}-\d{2}T[\d-]+Z/g, '<waktu>');
        const first = target.logs[0] ?? target.error?.message;
        if (first)
          assert.ok(
            norm(block.body).includes(norm(first.trim().split('\n')[0])),
            `/${c.path} (teks): tidak memuat "${first}":\n${block.body}`,
          );
      }
    });
    BATCH_COVERED.add(c.path);
  }
});

// ──────────────────────────────────────────────────────────────────────────────────────
// Cakupan registry
// ──────────────────────────────────────────────────────────────────────────────────────

interface ListedCommand {
  name: string;
  path: string[];
  usage: string;
  aliases: string[];
  runnable: boolean;
  subcommands: string[];
}

async function listCommands(): Promise<ListedCommand[]> {
  const run = await cli(['--list', '--json']);
  assert.equal(run.code, 0, run.stderr);
  return (JSON.parse(run.stdout) as { commands: ListedCommand[] }).commands;
}

describe('e2e statis: cakupan registry', () => {
  test('setiap node registry punya kasus e2e (command baru wajib ditambahkan ke CASES)', async () => {
    const commands = await listCommands();
    assert.ok(commands.length > 60, `registry hanya ${commands.length} node?`);
    const patternIds = new Set(
      commands.filter((c) => c.path[0] === 'patterns' && c.path.length === 2).map((c) => c.path.join(' ')),
    );
    const missing = commands.map((c) => c.path.join(' ')).filter((path) => !BATCH_COVERED.has(path) && !patternIds.has(path));
    assert.deepEqual(missing, [], `command tanpa kasus e2e: ${missing.join(', ')}`);
    const known = new Set(commands.map((c) => c.path.join(' ')));
    const stale = [...BATCH_COVERED].filter((p) => !known.has(p));
    assert.deepEqual(stale, [], `kasus untuk command yang sudah tidak ada: ${stale.join(', ')}`);
  });

  test('--list teks memuat semua command dan /help (view) memuat semua command registry', async () => {
    const commands = await listCommands();
    const env = makeEnv('help');
    const { envelope } = await runScript(env, ['/help']);
    const helpNames = new Set((envelope.steps[0].view?.commands as Array<{ path: string[] }>).map((c) => c.path.join(' ')));
    for (const c of commands) {
      if (c.path[0] === 'dashboard') continue; // perintah runner, bukan command registry
      assert.ok(helpNames.has(c.path.join(' ')), `/help tidak memuat /${c.path.join(' ')}`);
    }
    const text = await cli(['--list']);
    assert.equal(text.code, 0);
    for (const c of commands) assert.ok(text.stdout.includes(c.path.join(' ')), `--list (teks) tidak memuat ${c.path.join(' ')}`);
  });
});

// ──────────────────────────────────────────────────────────────────────────────────────
// Alias, pola grammar, kombinasi quiz
// ──────────────────────────────────────────────────────────────────────────────────────

describe('e2e statis: alias dan kombinasi argumen', { concurrency: CONCURRENCY }, () => {
  test('setiap alias meresolusi ke command kanonik yang sama (tanpa galat internal)', async () => {
    const commands = await listCommands();
    const aliasSteps: Array<{ alias: string; canonical: string; argv: string }> = [];
    for (const c of commands) {
      for (const alias of c.aliases) {
        if (c.path.join(' ') === 'exit') continue; // /exit menghentikan sisa skrip, dites terpisah
        const argv = [...c.path.slice(0, -1), alias].join(' ');
        aliasSteps.push({ alias, canonical: c.path.join(' '), argv });
      }
    }
    assert.ok(aliasSteps.length > 20, `hanya ${aliasSteps.length} alias ditemukan`);
    const env = makeEnv('alias');
    const { json, envelope } = await runScript(
      env,
      aliasSteps.map((a) => `/${a.argv}`),
    );
    logRun('alias', 'json', json, { aliases: aliasSteps.length });
    assert.equal(envelope.steps.length, aliasSteps.length);
    for (const [i, a] of aliasSteps.entries()) {
      const step = envelope.steps[i];
      assert.notEqual(step.error?.kind, 'unknown-command', `alias /${a.argv} tidak dikenali`);
      assert.notEqual(step.error?.kind, 'internal', `alias /${a.argv}: ${step.error?.message}`);
      assert.equal(step.command, a.canonical, `alias /${a.argv} harus meresolusi ke /${a.canonical}`);
      assert.ok(hasPayload(step), `alias /${a.argv}: KOSONG`);
    }
  });

  test('alias /exit (quit, q) menandai exit dan kode keluar 0', async () => {
    for (const alias of ['quit', 'q']) {
      const env = makeEnv(`exit-${alias}`);
      const run = await cli([alias, '--json', '--home', env.home, '--data', env.deck]);
      assert.equal(run.code, 0, run.stderr);
      const step = parseEnvelope(run, alias).steps[0];
      assert.equal(step.command, 'exit');
      assert.equal(step.exit, true);
    }
  });

  test('/patterns <id> menampilkan detail untuk setiap pola (rumus, penjelasan, contoh)', async () => {
    const commands = await listCommands();
    const ids = commands.filter((c) => c.path[0] === 'patterns' && c.path.length === 2).map((c) => c.path[1]);
    assert.equal(ids.length, PATTERN_COUNT);
    const env = makeEnv('patterns');
    const { envelope, text } = await runScript(
      env,
      ids.map((id) => `/patterns ${id}`),
      { text: true },
    );
    for (const [i, id] of ids.entries()) {
      const step = envelope.steps[i];
      assert.equal(step.ok, true, `/patterns ${id}: ${JSON.stringify(step.error)}`);
      const pattern = step.view?.pattern as Json;
      assert.equal(pattern.id, id);
      assert.ok(String(pattern.formula).length > 0, `/patterns ${id}: formula kosong`);
      assert.ok(String(pattern.explanation).length > 0, `/patterns ${id}: penjelasan kosong`);
      assert.ok((pattern.examples as unknown[]).length > 0, `/patterns ${id}: contoh kosong`);
    }
    const blocks = textBlocks(text?.stdout ?? '');
    assert.equal(blocks.length, ids.length);
    for (const b of blocks) assert.notEqual(b.body, '', `${b.header}: teks KOSONG`);
  });

  test('/patterns <id-salah> gagal dengan pesan, bukan kosong', async () => {
    const env = makeEnv('patterns-bad');
    const { envelope } = await runScript(env, ['/patterns tidak-ada']);
    const step = envelope.steps[0];
    assert.ok(hasPayload(step));
    assert.notEqual(step.error?.kind, 'internal');
  });

  const modes = ['type', 'choice', 'flash'] as const;
  const directions = ['id-ja', 'ja-id', 'mixed'] as const;
  for (const mode of modes) {
    for (const dir of directions) {
      test(`/quiz -m ${mode} -d ${dir} --auto correct selesai dan semua soal benar`, async () => {
        const env = makeEnv(`quiz-${mode}-${dir}`);
        const { envelope, text } = await runScript(env, [`/quiz all -m ${mode} -d ${dir} -n 5 --auto correct`], { text: true });
        const step = envelope.steps[0];
        assert.equal(step.ok, true, JSON.stringify(step.error));
        assert.equal(step.session?.status, 'finished');
        assert.equal(questionsOf(step).length, 5);
        assert.equal(resultsOf(step).length, 5);
        assert.equal(step.session?.summary.correct, 5, `mode ${mode}/${dir}: ${JSON.stringify(step.session?.summary)}`);
        for (const q of questionsOf(step)) {
          assert.ok((q.answers as string[]).length > 0, 'soal tanpa kunci jawaban');
          assert.ok(String(q.prompt).length > 0, 'soal tanpa prompt');
          if (mode === 'choice') assert.equal((q.choices as string[]).length, 4);
        }
        assert.ok(textBlocks(text?.stdout ?? '')[0].body.includes('Ringkasan'), 'teks quiz harus memuat ringkasan');
      });
    }
  }

  const lessonSpecs: Array<[string, number[]]> = [
    ['1', [1]],
    ['2', [2]],
    ['1-2', [1, 2]],
    ['1,2', [1, 2]],
    ['all', [1, 2]],
  ];
  for (const [spec, expected] of lessonSpecs) {
    test(`/quiz ${spec} hanya mengambil soal dari pelajaran ${expected.join(',')}`, async () => {
      const env = makeEnv(`quiz-lesson-${spec}`);
      const { envelope } = await runScript(env, [`/quiz ${spec} -n 12 --auto correct`]);
      const step = envelope.steps[0];
      assert.equal(step.ok, true, JSON.stringify(step.error));
      assert.ok(questionsOf(step).length > 0, `/quiz ${spec}: tidak ada soal`);
      const lessons = new Set(questionsOf(step).flatMap((q) => q.lessons as number[]));
      assert.deepEqual([...lessons].sort(), [...expected].sort());
    });
  }

  test('/quiz -l, --no-shuffle, --no-typo, --no-hints diteruskan ke config sesi', async () => {
    const env = makeEnv('quiz-flags');
    const { envelope } = await runScript(env, ['/quiz -l 2 -n 3 --no-shuffle --no-typo --no-hints --auto correct']);
    const step = envelope.steps[0];
    assert.equal(step.ok, true, JSON.stringify(step.error));
    const config = step.session?.config as Json;
    assert.equal(config.shuffle, false);
    assert.equal(config.typo, false);
    assert.equal(config.hints, false);
    assert.deepEqual([...new Set(questionsOf(step).flatMap((q) => q.lessons as number[]))], [2]);
  });

  test('/quiz --weak hanya memuat kata yang pernah salah; tanpa kata lemah gagal dengan pesan', async () => {
    const env = makeEnv('quiz-weak');
    const { envelope } = await runScript(env, ['/quiz --weak --auto correct', WRONG_QUIZ, '/quiz --weak --auto correct']);
    assert.equal(envelope.steps[0].ok, false);
    assert.ok(hasPayload(envelope.steps[0]), '/quiz --weak tanpa kata lemah tidak boleh kosong');
    assert.equal(envelope.steps[0].error?.kind, 'usage');
    const wrongPrompts = new Set(questionsOf(envelope.steps[1]).map((q) => q.prompt));
    const weak = envelope.steps[2];
    assert.equal(weak.ok, true, JSON.stringify(weak.error));
    assert.equal(questionsOf(weak).length, 4);
    for (const q of questionsOf(weak)) assert.ok(wrongPrompts.has(q.prompt), `soal --weak "${q.prompt}" bukan kata yang salah`);
  });

  for (const dir of ['id-ja', 'ja-id'] as const) {
    test(`/translate ${dir} --auto cycle menghasilkan nilai bervariasi dan tersimpan di /gstats`, async () => {
      const env = makeEnv(`translate-${dir}`);
      const { envelope } = await runScript(env, [`/translate ${dir} 4 --auto cycle`, '/gstats']);
      const step = envelope.steps[0];
      assert.equal(step.ok, true, JSON.stringify(step.error));
      const items = step.session?.items as Json[];
      assert.equal(items.length, 4);
      assert.ok(
        new Set(items.map((i) => i.grade?.verdict)).size > 1,
        `--auto cycle harus bervariasi: ${items.map((i) => i.grade?.verdict)}`,
      );
      assert.ok((envelope.steps[1].view?.patterns as unknown[]).length > 0);
    });
  }
});

// ──────────────────────────────────────────────────────────────────────────────────────
// Kontrol di dalam sesi (build/quiz): aksi tidak boleh menghasilkan notice palsu
// ──────────────────────────────────────────────────────────────────────────────────────

describe('e2e statis: kontrol di dalam sesi', { concurrency: CONCURRENCY }, () => {
  const eventsOf = (s: StepJson, i = 0) => ((s.session?.items as Json[])[i].events as Json[]) ?? [];

  test('/build: token aksi h/u/c/s tidak ikut dianggap potongan ("Potongan \'h\' tidak ada")', async () => {
    const env = makeEnv('build-actions');
    const { envelope } = await runScript(env, [
      { command: '/build n-wa-n-desu 1', answers: ['h'] },
      { command: '/build n-wa-n-desu 1', answers: ['1 u'] },
      { command: '/build n-wa-n-desu 1', answers: ['1 c'] },
      { command: '/build n-wa-n-desu 1', answers: ['s'] },
    ]);
    const spurious = /Potongan '.*' tidak ada/;
    const types = envelope.steps.map((s) => eventsOf(s).map((e) => e.type));
    assert.ok(types[0].includes('hint'), `h harus memberi hint: ${types[0]}`);
    assert.ok(types[1].includes('undo'), `u harus undo: ${types[1]}`);
    assert.ok(types[2].includes('clear'), `c harus clear: ${types[2]}`);
    assert.ok(types[3].includes('skip'), `s harus skip: ${types[3]}`);
    for (const s of envelope.steps) {
      for (const e of eventsOf(s)) assert.doesNotMatch(String(e.text ?? ''), spurious, `notice palsu: ${JSON.stringify(e)}`);
    }
    assert.equal((envelope.steps[3].session?.items as Json[])[0].grade?.verdict, 'skipped');
  });

  test('/build: nomor potongan, teks potongan, dan urutan salah memberi verdict berbeda', async () => {
    const env = makeEnv('build-verdicts');
    const { envelope } = await runScript(env, [
      '/build n-wa-n-desu 1 --auto correct',
      '/build n-wa-n-desu 1 --auto wrong',
      '/build n-wa-n-desu 1 --auto close',
      '/build n-wa-n-desu 1 --auto skip',
    ]);
    const verdicts = envelope.steps.map((s) => (s.session?.items as Json[])[0].grade?.verdict);
    assert.deepEqual(verdicts, ['correct', 'wrong', 'close', 'skipped']);
  });

  test('/build tanpa --answer/--auto = preview (kunci jawaban ada, tidak ada yang tersimpan)', async () => {
    const env = makeEnv('build-preview');
    const { envelope } = await runScript(env, ['/build n-wa-n-desu 2', '/gstats']);
    const session = envelope.steps[0].session as Json;
    assert.equal(session.status, 'preview');
    for (const item of session.items as Json[]) assert.ok(String(item.expected).length > 0, 'preview harus menampilkan kunci');
    assert.equal(envelope.steps[1].view?.mistakes.total, 0, 'preview tidak boleh mencatat kesalahan');
  });

  test('/build dengan susunan belum lengkap berstatus incomplete dan memberi peringatan', async () => {
    const env = makeEnv('build-incomplete');
    const { envelope } = await runScript(env, [{ command: '/build n-wa-n-desu 2', answers: ['1'] }]);
    const step = envelope.steps[0];
    assert.equal(step.session?.status, 'incomplete');
    assert.match(step.logs.join('\n'), /susunan belum lengkap/);
  });

  test('quiz: :hint :skip :pause :resume :stop bekerja di dalam sesi dan tercatat sebagai event', async () => {
    const env = makeEnv('quiz-controls');
    const { envelope } = await runScript(env, [
      { command: '/quiz 1 -n 3', answers: [':hint', 'x', ':skip', ':pause', ':resume', '/stop'] },
      { command: '/quiz 1 -n 3 -m choice', answers: [':hint', '1', ':skip', ':stop'] },
    ]);
    const first = envelope.steps[0];
    assert.equal(first.ok, true, JSON.stringify(first.error));
    const kinds = (first.session?.events as Json[]).map((e) => `${e.type}:${e.input ?? ''}`);
    for (const expected of ['command:hint', 'command:skip', 'command:pause', 'command:resume']) {
      assert.ok(kinds.includes(expected), `event ${expected} tidak ada: ${kinds}`);
    }
    assert.equal(first.session?.status, 'stopped');
    for (const e of (first.session?.events as Json[]).filter((e) => e.type === 'command')) {
      assert.equal(e.error, null, `:${e.input} gagal di dalam quiz: ${e.error}`);
      assert.ok((e.logs as string[]).length > 0, `:${e.input} tidak memberi pesan (kosong)`);
    }
    assert.equal(envelope.steps[1].ok, true, JSON.stringify(envelope.steps[1].error));
  });

  test('quiz: jawaban kosong untuk mode flash (buka kunci) lalu y/n dihitung benar/salah', async () => {
    const env = makeEnv('quiz-flash');
    const { envelope } = await runScript(env, [{ command: '/quiz 1 -n 2 -m flash', answers: ['', 'y', '', 'n'] }]);
    const results = resultsOf(envelope.steps[0]);
    assert.deepEqual(
      results.map((r) => r.verdict),
      ['correct', 'wrong'],
    );
  });
});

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
    assert.equal(stats.view?.totals.answers, 0);
    assert.equal((weak.view?.words as unknown[]).length, 0);
    assert.equal((history.view?.sessions as unknown[]).length, 0);
    assert.equal(
      (gstats.view?.patterns as unknown[]).length,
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
    assert.equal(stats1.view?.totals.answers, 4);
    assert.equal(stats1.view?.totals.accuracy, 0);
    assert.equal((weak.view?.words as unknown[]).length, 4);
    assert.equal((history.view?.sessions as unknown[]).length, 1);
    assert.deepEqual(new Set(questionsOf(retry).map((q) => q.prompt)), wrongWords, '/retry harus mengulang kata yang salah saja');
    assert.equal(retry.session?.summary.correct, 4);
    assert.equal(stats2.view?.totals.answers, 8);
    assert.equal(stats2.view?.totals.sessions, 2);
    assert.equal(due.ok, true, JSON.stringify(due.error));
    assert.ok(questionsOf(due).length > 0, '/due setelah +2d harus punya soal');
    assert.equal(stats3.view?.totals.sessions, 3);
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
    const days = (envelope.steps[3].view?.week as Json).days as Json[];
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
    assert.equal(before.view?.mistakes.total, 0);
    assert.equal(afterStats.view?.mistakes.total, 4, '2 kesalahan build + 2 translate');
    assert.match(textBlocks(text?.stdout ?? '')[3].body, /Kesalahan: 4/);
  });

  test('add -> words -> search (kana, katakana, romaji, arti) -> edit -> rm', async () => {
    const env = makeEnv('crud');
    const { envelope, text } = await runScript(
      env,
      [
        '/add 2 kuruma | mobil kecil',
        '/words 2',
        '/search kuruma',
        '/search クルマ',
        '/search くるま',
        '/search mobil kecil',
        '/edit 2 7 densha | kereta',
        '/search kuruma',
        '/search densha',
        '/rm 2 7',
        '/search densha',
        '/words 2',
      ],
      { text: true },
    );
    const s = envelope.steps;
    assert.match(s[0].logs.join('\n'), /Ditambahkan: .*くるま = mobil kecil.*romaji → kana/);
    assert.equal(s[1].view?.count, 7);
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
    assert.equal(s[11].view?.count, 6);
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
    assert.equal(s[6].view?.totals.answers, 0);
    assert.deepEqual(s[9].view?.totals, s[2].view?.totals, 'statistik kata harus kembali sama');
    assert.deepEqual(
      s[10].view?.patterns,
      s[3].view?.patterns,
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
      '/words',
      'dashboard',
      `/set dataDir ${env.deck}`,
      '/lessons',
      `/import ${extra}`,
      '/words 7',
    ]);
    const s = envelope.steps;
    for (const step of s) assert.equal(step.ok, true, `${step.input}: ${JSON.stringify(step.error)}`);
    assert.match(s[1].logs.join('\n'), /1 pelajaran, 2 kata/);
    assert.equal(s[2].view?.totalWords, 2);
    assert.equal(s[3].view?.cardCount, 2);
    assert.match(s[5].logs.join('\n'), new RegExp(`2 pelajaran, ${FIXTURE_WORDS} kata`));
    assert.equal(s[7].view?.count, 2);
  });

  test('persistensi antar-proses: state tersimpan lewat --home bersama, --fresh tidak memakainya', async () => {
    const env = makeEnv('persist');
    const quiz = await env.cli(['quiz', '1', '-n', '3', '--auto', 'wrong', '--json']);
    assert.equal(quiz.code, 0, quiz.stderr);
    const set = await env.cli(['set', 'mode', 'flash', '--json']);
    assert.equal(set.code, 0, set.stderr);
    const stats = parseEnvelope(await env.cli(['stats', '--json']), 'stats').steps[0];
    assert.equal(stats.view?.totals.answers, 3);
    const weak = parseEnvelope(await env.cli(['weak', '--json']), 'weak').steps[0];
    assert.equal((weak.view?.words as unknown[]).length, 3);
    const settings = parseEnvelope(await env.cli(['settings', '--json']), 'settings').steps[0];
    assert.equal(settings.view?.settings.mode, 'flash');
    const fresh = parseEnvelope(await cli(['stats', '--fresh', '--json', '--data', env.deck]), 'fresh').steps[0];
    assert.equal(fresh.view?.totals.answers, 0, '--fresh harus DB baru');
  });
});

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
    const prompts = (e: Envelope) => questionsOf(e.steps[0]).map((q) => q.prompt);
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
    const config = parseEnvelope(run, 'set-flag').steps.at(-1)?.session?.config as Json;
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
    assert.equal((parseEnvelope(single, 'translate').steps[0].session?.items as Json[])[0].grade?.verdict, 'wrong');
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
    assert.equal(viaFile.steps[3].view?.totals.sessions, 3);
    const viaStdin = parseEnvelope(
      await cli(['--script', '-', '--json', '--home', makeEnv('script-stdin').home, '--data', env.deck, '--fresh'], {
        input: flow,
      }),
      'script stdin',
    );
    assert.equal(viaStdin.steps.length, 4);
    assert.equal(viaStdin.steps[3].view?.totals.sessions, 3);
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
