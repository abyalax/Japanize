/**
 * Daftar perintah command PALETTE.
 * Pola dari @japanize/shared CommandRegistry, analog kosakata/shell/commands/*.py.
 *
 * P1: /quiz, /retry, /words, /add, /edit, /rm, /stats, /set sudah jalan.
 * P4.1/P4.4: /import, /export, /import-progress, /backup, /restore.
 *
 * Pengaturan (/set <kunci> <nilai> dan alias top-level /direction, /mode, ...) memakai satu tabel
 * SETTINGS: parse, tampilan, dan penyimpanan ditulis sekali di changeSetting().
 */

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  buildQuestions,
  canonId,
  DataError,
  grammar,
  kana,
  loadDeck,
  makeCard,
  type Question,
  type QuizConfig,
  type Rng,
  squash,
} from '@japanize/core';
import {
  addCard,
  backupDatabaseFile,
  CardError,
  deleteAllStats,
  deleteCard,
  exportProgress,
  getAllWordStats,
  getCards,
  getLessonNumbers,
  ImportError,
  importDeck,
  importProgress,
  loadSettings,
  saveSettings,
  updateCard,
} from '@japanize/database';
import type { ProgressState } from '@japanize/hooks';
import {
  type Card,
  CommandRegistry,
  type CommandSpec,
  DIRECTION_LABEL,
  type Direction,
  deckSize,
  lessonNumbers,
  MODE_LABEL,
  type Mode,
  normalizeDirection,
  normalizeMode,
  parseLessons,
  type Settings,
} from '@japanize/shared';
import type React from 'react';
import { type AppContext, resolveDbPath, resolveHome } from './db.js';
import { type GrammarParams, loadGrammar, parseGrammarArgs } from './grammar.js';
import { parseQuizArgs, retryQuestions, UsageError } from './quiz.js';

export type GrammarScreen = 'patterns' | 'build' | 'translate' | 'gstats';
export type Screen = 'dashboard' | 'help' | 'quiz' | 'words' | 'stats' | 'settings' | 'weak' | 'history' | GrammarScreen;

export interface LastQuiz {
  /** soal yang salah/dilewati pada quiz terakhir */
  wrong: Question[];
  config: QuizConfig;
}

export interface QuizControls {
  /** minta hint untuk soal aktif; null bila tidak ada quiz atau hint dimatikan */
  hint: () => string | null;
  /** lewati soal aktif */
  skip: () => void;
  /** hentikan quiz (selesai dini) */
  stop: () => void;
  /** pause quiz (bekukan timer dan state) */
  pause: () => void;
  /** resume quiz (lanjutkan setelah pause) */
  resume: () => void;
  /** cek apakah quiz sedang aktif */
  isQuizActive: () => boolean;
  /** cek apakah quiz sedang di-pause */
  isPaused: () => boolean;
}

export interface GrammarControls {
  /** true bila layar /build sedang menampilkan soal yang belum dijawab */
  isActive: () => boolean;
  hint: () => void;
  skip: () => void;
  undo: () => void;
  clear: () => void;
}

export interface CliCtx {
  app: AppContext;
  progress: ProgressState;
  log: (message: string) => void;
  setScreen: (screen: Screen) => void;
  /** buka layar Grammar Engine; tiap panggilan memulai sesi baru */
  openGrammar: (screen: GrammarScreen, params?: GrammarParams) => void;
  exit: () => void;
  /** buka layar quiz dengan soal yang sudah disusun */
  startQuiz: (config: QuizConfig, questions: Question[]) => void;
  lastQuiz: () => LastQuiz | null;
  /** buka layar daftar kata; null = ringkasan semua pelajaran */
  showWords: (lesson: number | null) => void;
  showStats: () => void;
  /** dipanggil setelah isi tabel cards berubah (/add, /edit, /rm) */
  cardsChanged: () => void;
  /** buka layar pengaturan */
  showSettings: () => void;
  /** buka layar kata lemah */
  showWeak: (limit?: number) => void;
  /** buka layar riwayat sesi */
  showHistory: (limit?: number) => void;
  /** muat ulang data kosakata dari disk; `dir` (opsional) = folder baru, dipakai runner statis */
  reloadDeck: (dir?: string) => void;
  /** sumber acak untuk menyusun soal; kosong = Math.random. Diisi runner statis (--seed) agar deterministik. */
  rng?: Rng;
  /** kontrol quiz yang sedang berjalan (hanya aktif saat di layar Quiz) */
  quiz: React.MutableRefObject<QuizControls>;
  /** kontrol sesi /build yang sedang tampil (subperintah /build hint, /build skip, ...) */
  grammar?: React.MutableRefObject<GrammarControls>;
  /** screen saat ini (untuk filtering command PALETTE.) */
  currentScreen: Screen;
}

export const registry = new CommandRegistry<CliCtx>();

/** Filter `when`: perintah yang tidak berlaku saat quiz berjalan. */
const outsideQuiz = (ctx: CliCtx): boolean => ctx.currentScreen !== 'quiz';
/** Filter `when`: perintah kontrol quiz, hanya di layar Quiz. */
const onlyInQuiz = (ctx: CliCtx): boolean => ctx.currentScreen === 'quiz';
/** Filter `when`: subperintah /build, hanya di layar build. */
const onlyInBuild = (ctx: CliCtx): boolean => ctx.currentScreen === 'build';

/** Kontrol /build; melempar bila layar build tidak aktif atau soal sudah dijawab. */
function requireBuild(ctx: CliCtx): GrammarControls {
  const controls = ctx.grammar?.current;
  if (ctx.currentScreen !== 'build' || !controls?.isActive()) {
    throw new UsageError('Perintah ini hanya bisa digunakan saat sesi /build sedang berjalan.');
  }
  return controls;
}

// --------------------------------------------------------------------------------------
// Pengaturan: tabel tunggal untuk /set <kunci> <nilai> dan alias top-level-nya
// --------------------------------------------------------------------------------------
type SettingKey = keyof Settings;

interface SettingSpec {
  key: SettingKey;
  /** nama tampilan di pesan, mis. "Arah" */
  label: string;
  summary: string;
  /** teks nilai -> nilai tersimpan; melempar bila tidak valid */
  parse: (raw: string, ctx: CliCtx) => Settings[SettingKey];
  /** nilai tersimpan -> teks yang ditampilkan ke pengguna */
  describe: (value: Settings[SettingKey]) => string;
  /** dijalankan setelah nilai tersimpan (mis. muat ulang deck) */
  after?: (ctx: CliCtx, value: Settings[SettingKey]) => void;
}

const boolSetting = (key: SettingKey, label: string): SettingSpec => ({
  key,
  label,
  summary: `${label} (on/off)`,
  parse: (raw) => ['true', '1', 'on'].includes(raw.trim().toLowerCase()),
  describe: (value) => (value ? 'aktif' : 'nonaktif'),
});

const SETTINGS: Record<SettingKey, SettingSpec> = {
  dataDir: {
    key: 'dataDir',
    label: 'Folder data',
    summary: 'Folder data kosakata',
    parse: (raw) => {
      if (!existsSync(raw)) throw new UsageError(`Folder tidak ditemukan: ${raw}`);
      return raw;
    },
    describe: (value) => (value ? String(value) : '(default)'),
    after: (ctx, value) => ctx.reloadDeck(typeof value === 'string' && value ? value : undefined),
  },
  direction: {
    key: 'direction',
    label: 'Arah',
    summary: 'Arah terjemahan default (id-ja, ja-id, mixed)',
    parse: (raw) => normalizeDirection(raw),
    describe: (value) => DIRECTION_LABEL[value as Direction],
  },
  lessons: {
    key: 'lessons',
    label: 'Pelajaran aktif',
    summary: 'Pelajaran aktif: all atau daftar seperti 1-3,5',
    parse: (raw, ctx) => {
      const available = ctx.app.deck ? lessonNumbers(ctx.app.deck) : [];
      const parsed = parseLessons(raw, available);
      return parsed === null ? 'all' : parsed.join(',');
    },
    describe: (value) => String(value),
  },
  mode: {
    key: 'mode',
    label: 'Mode',
    summary: 'Mode quiz default (type, choice, flash)',
    parse: (raw) => normalizeMode(raw),
    describe: (value) => MODE_LABEL[value as Mode],
  },
  count: {
    key: 'count',
    label: 'Jumlah soal',
    summary: 'Jumlah soal default (0 = semua)',
    parse: (raw) => {
      const text = raw.trim().toLowerCase();
      return text === 'all' || text === 'semua' ? 0 : parseLessonNumber(raw);
    },
    describe: (value) => (value === 0 ? 'semua' : String(value)),
  },
  shuffle: boolSetting('shuffle', 'Acak soal'),
  typo: boolSetting('typo', 'Toleransi typo'),
  hints: boolSetting('hints', 'Hint'),
  strict: boolSetting('strict', 'Mode ketat'),
  choices: {
    key: 'choices',
    label: 'Jumlah pilihan',
    summary: 'Jumlah pilihan ganda',
    parse: (raw) => parseLessonNumber(raw),
    describe: (value) => String(value),
  },
  timer: boolSetting('timer', 'Timer'),
  sound: boolSetting('sound', 'Efek suara'),
  audio: boolSetting('audio', 'Audio pelafalan'),
};

const SETTING_KEYS = Object.keys(SETTINGS) as SettingKey[];

/** Satu-satunya tempat yang menulis pengaturan: muat, ubah satu kunci, simpan, lalu catat perubahan. */
function changeSetting(ctx: CliCtx, spec: SettingSpec, value: Settings[SettingKey]): void {
  const db = ctx.app.db;
  const settings = loadSettings(db);
  const before = settings[spec.key];
  saveSettings(db, { ...settings, [spec.key]: value } as Settings);
  ctx.log(`${spec.label} diubah: ${spec.describe(before)} → ${spec.describe(value)}`);
  spec.after?.(ctx, value);
}

interface SettingCommandOptions {
  name?: string;
  aliases?: readonly string[];
  summary?: string;
  usage?: string;
  group?: string;
  when?: CommandSpec<CliCtx>['when'];
  /** tampilan tanpa argumen; bawaannya menampilkan nilai saat ini */
  show?: (ctx: CliCtx, spec: SettingSpec) => void;
}

/** Perintah yang menampilkan atau mengubah satu pengaturan. Dipakai /set <kunci> dan alias top-level. */
function settingCommand(spec: SettingSpec, opts: SettingCommandOptions = {}): CommandSpec<CliCtx> {
  return {
    name: opts.name ?? spec.key,
    aliases: opts.aliases,
    summary: opts.summary ?? spec.summary,
    usage: opts.usage,
    group: opts.group ?? 'Pengaturan',
    when: opts.when,
    handler: (ctx, args) => {
      if (args.length === 0) {
        if (opts.show) return opts.show(ctx, spec);
        ctx.log(`${spec.label} saat ini: ${spec.describe(loadSettings(ctx.app.db)[spec.key])}`);
        return;
      }
      changeSetting(ctx, spec, spec.parse(args.join(' '), ctx));
    },
  };
}

registry.register({
  name: 'set',
  summary: `Set pengaturan: ${SETTING_KEYS.join(', ')}`,
  usage: '/set <kunci> <nilai>',
  group: 'Pengaturan',
  when: outsideQuiz,
  subcommands: SETTING_KEYS.map((key) =>
    settingCommand(SETTINGS[key], { summary: SETTINGS[key].summary, usage: `/set ${key} <nilai>` }),
  ),
});

registry.register(
  settingCommand(SETTINGS.direction, {
    name: 'direction',
    usage: '/direction [id-ja|ja-id|mixed]',
    summary: 'Set arah terjemahan default',
    when: outsideQuiz,
  }),
);

registry.register(
  settingCommand(SETTINGS.mode, {
    name: 'mode',
    usage: '/mode [type|choice|flash]',
    summary: 'Set mode quiz default',
    when: outsideQuiz,
  }),
);

registry.register(
  settingCommand(SETTINGS.count, {
    name: 'count',
    usage: '/count [N|all]',
    summary: 'Set jumlah soal default (0 = semua)',
    when: outsideQuiz,
  }),
);

registry.register(
  settingCommand(SETTINGS.dataDir, {
    name: 'data',
    usage: '/data [folder]',
    summary: 'Tampilkan atau set folder data kosakata',
    group: 'Data',
    when: outsideQuiz,
    show: (ctx) => {
      const dir = ctx.app.dataDir;
      ctx.log(dir ? `Folder data: ${dir}` : 'Belum ada folder data. Set env JAPANIZE_DATA atau gunakan /data <folder>.');
    },
  }),
);

registry.register(
  settingCommand(SETTINGS.lessons, {
    name: 'lessons',
    usage: '/lessons [spec]',
    summary: 'Lihat atau set pelajaran aktif',
    group: 'Data',
    when: outsideQuiz,
    show: (ctx) => {
      const deck = ctx.app.deck;
      if (!deck) {
        ctx.log('Deck belum termuat. Cek /data.');
        return;
      }
      const numbers = lessonNumbers(deck);
      ctx.log(`${numbers.length} pelajaran, ${deckSize(deck)} kata total: ${numbers.join(', ')}`);
    },
  }),
);

registry.register({
  name: 'switch',
  summary: 'Balik arah terjemahan (id-ja ⇄ ja-id)',
  group: 'Pengaturan',
  when: outsideQuiz,
  handler: (ctx) => {
    const current = loadSettings(ctx.app.db).direction;
    changeSetting(ctx, SETTINGS.direction, current === 'id-ja' ? 'ja-id' : 'id-ja');
  },
});

// --------------------------------------------------------------------------------------
// Umum
// --------------------------------------------------------------------------------------
registry.register({
  name: 'search',
  summary: 'Cari kata lintas Indonesia/Jepang/romaji',
  usage: '/search <kata>',
  group: 'Data',
  when: outsideQuiz,
  handler: (ctx, args) => {
    if (args.length === 0) throw new UsageError('Pemakaian: /search <kata>');
    const query = args.join(' ').toLowerCase();
    const cards = getCards(ctx.app.db);
    const results = cards.filter((c) => {
      const idMatch = c.idn.toLowerCase().includes(query);
      const jaMatch = c.ja.toLowerCase().includes(query);
      return idMatch || jaMatch;
    });
    if (results.length === 0) {
      ctx.log(`Tidak ditemukan: "${query}"`);
      return;
    }
    ctx.log(`Ditemukan ${results.length} kata untuk "${query}":`);
    for (const card of results.slice(0, 20)) {
      ctx.log(`  P${card.lesson} ${card.ja} = ${card.idn}`);
    }
    if (results.length > 20) ctx.log(`  ... dan ${results.length - 20} lainnya`);
  },
});

registry.register({
  name: 'check',
  summary: 'Validasi sinkronisasi data',
  group: 'Data',
  when: outsideQuiz,
  handler: (ctx) => {
    const cards = getCards(ctx.app.db);
    const wordStats = getAllWordStats(ctx.app.db);
    const cardKeys = new Set(cards.map((c) => `${c.lesson}|${c.ja.replace(/\s+/g, '')}`));
    const orphanStats = wordStats.filter((s) => !cardKeys.has(s.cardKey));
    if (orphanStats.length === 0) {
      ctx.log('Sinkronisasi data OK. Semua statistik merujuk ke kata yang ada.');
    } else {
      ctx.log(`Peringatan: ${orphanStats.length} statistik merujuk ke kata yang tidak ada.`);
    }
  },
});

registry.register({
  name: 'reload',
  summary: 'Muat ulang data dari disk',
  group: 'Data',
  when: outsideQuiz,
  handler: (ctx) => {
    ctx.reloadDeck();
    ctx.log('Data dimuat ulang dari disk.');
  },
});

registry.register({
  name: 'version',
  summary: 'Tampilkan versi japanize',
  group: 'Sistem',
  when: outsideQuiz,
  handler: (ctx) => {
    ctx.log('japanize v0.1.0');
  },
});

registry.register({
  name: 'help',
  summary: 'Tampilkan daftar perintah atau detail satu perintah (mis. /help set dataDir)',
  usage: '/help [command]',
  group: 'Sistem',
  aliases: ['?'],
  when: outsideQuiz,
  handler: (ctx, args) => {
    if (args.length === 0) {
      ctx.setScreen('help');
      return;
    }
    const path = args.map((arg) => arg.replace(/^\//, '').toLowerCase());
    const cmd = registry.get(path);
    if (!cmd) {
      ctx.log(`Perintah tidak dikenal: ${path.join(' ')}. Ketik /help untuk daftar.`);
      return;
    }
    ctx.log(`${cmd.usage} — ${cmd.summary}`);
    if (cmd.aliases.length > 0) ctx.log(`Alias: ${cmd.aliases.join(', ')}`);
    if (cmd.subcommands.length > 0) ctx.log(`Subperintah: ${cmd.subcommands.map((s) => s.name).join(', ')}`);
    ctx.log(`Grup: ${cmd.group}`);
  },
});

// --------------------------------------------------------------------------------------
// Quiz (P1.3 / P1.4)
// --------------------------------------------------------------------------------------
/** Susun dan mulai quiz dari argumen perintah (dipakai /quiz dan /due). */
function startQuizFromArgs(ctx: CliCtx, args: readonly string[]): void {
  const db = ctx.app.db;
  const cards = getCards(db);
  if (cards.length === 0) {
    throw new UsageError('Belum ada kata. Set JAPANIZE_DATA ke folder data atau tambah dengan /add.');
  }
  const config = parseQuizArgs(args, loadSettings(db), getLessonNumbers(db));
  const questions = buildQuestions(cards, config, ctx.progress.stats, ctx.rng);
  ctx.startQuiz(config, questions);
}

registry.register({
  name: 'quiz',
  aliases: ['start', 'mulai'],
  summary: 'Mulai quiz dengan pengaturan aktif (bisa di-override)',
  usage: '/quiz [pelajaran] [-d arah] [-l pelajaran] [-m mode] [-n jumlah] [--weak | --due]',
  group: 'Quiz',
  when: outsideQuiz,
  handler: (ctx, args) => startQuizFromArgs(ctx, args),
});

registry.register({
  name: 'due',
  aliases: ['jatuh-tempo'],
  summary: 'Ulangi kata yang jatuh tempo menurut jadwal SRS (paling terlambat dulu)',
  usage: '/due [pelajaran] [-d arah] [-m mode] [-n jumlah]',
  group: 'Quiz',
  when: outsideQuiz,
  handler: (ctx, args) => startQuizFromArgs(ctx, [...args, '--due']),
});

registry.register({
  name: 'retry',
  aliases: ['ulang'],
  summary: 'Ulangi kata yang salah dari quiz terakhir',
  group: 'Quiz',
  when: outsideQuiz,
  handler: (ctx) => {
    const last = ctx.lastQuiz();
    if (!last || last.wrong.length === 0) {
      throw new UsageError('Belum ada kata salah dari quiz terakhir. Jalankan /quiz dulu.');
    }
    ctx.startQuiz(last.config, retryQuestions(last.wrong, last.config));
  },
});

// --------------------------------------------------------------------------------------
// Quiz Controls (hanya aktif saat di layar Quiz)
// --------------------------------------------------------------------------------------
const QUIZ_ONLY_MSG = 'Perintah ini hanya bisa digunakan saat quiz sedang berjalan.';
const QUIZ_PAUSED_MSG = 'Quiz sedang di-pause. Gunakan /resume untuk melanjutkan.';

/** Pastikan quiz sedang berjalan; kecuali `allowPaused`, quiz yang di-pause juga ditolak. */
function requireActiveQuiz(ctx: CliCtx, allowPaused = false): void {
  if (!ctx.quiz.current.isQuizActive()) throw new UsageError(QUIZ_ONLY_MSG);
  if (!allowPaused && ctx.quiz.current.isPaused()) throw new UsageError(QUIZ_PAUSED_MSG);
}

registry.register({
  name: 'hint',
  aliases: ['petunjuk'],
  summary: 'Tampilkan hint untuk soal aktif',
  group: 'Quiz',
  when: onlyInQuiz,
  handler: (ctx) => {
    requireActiveQuiz(ctx);
    const hint = ctx.quiz.current.hint();
    if (hint === null) {
      ctx.log('Hint tidak tersedia untuk soal ini atau fitur hint dimatikan.');
    } else {
      ctx.log(`Hint: ${hint}`);
    }
  },
});

registry.register({
  name: 'skip',
  aliases: ['lewati'],
  summary: 'Lewati soal aktif',
  group: 'Quiz',
  when: onlyInQuiz,
  handler: (ctx) => {
    requireActiveQuiz(ctx);
    ctx.quiz.current.skip();
    ctx.log('Soal dilewati.');
  },
});

registry.register({
  name: 'stop',
  aliases: ['selesai', 'berhenti'],
  summary: 'Hentikan quiz dan lihat ringkasan',
  group: 'Quiz',
  when: onlyInQuiz,
  handler: (ctx) => {
    requireActiveQuiz(ctx, true);
    ctx.quiz.current.stop();
    ctx.log('Quiz dihentikan.');
  },
});

registry.register({
  name: 'pause',
  aliases: ['jeda'],
  summary: 'Pause quiz (bekukan timer dan state)',
  group: 'Quiz',
  when: onlyInQuiz,
  handler: (ctx) => {
    requireActiveQuiz(ctx, true);
    if (ctx.quiz.current.isPaused()) {
      ctx.log('Quiz sudah di-pause.');
      return;
    }
    ctx.quiz.current.pause();
    ctx.log('Quiz di-pause. Gunakan /resume untuk melanjutkan.');
  },
});

registry.register({
  name: 'resume',
  aliases: ['lanjut'],
  summary: 'Lanjutkan quiz yang di-pause',
  group: 'Quiz',
  when: onlyInQuiz,
  handler: (ctx) => {
    requireActiveQuiz(ctx, true);
    if (!ctx.quiz.current.isPaused()) {
      ctx.log('Quiz tidak sedang di-pause.');
      return;
    }
    ctx.quiz.current.resume();
    ctx.log('Quiz dilanjutkan.');
  },
});

// --------------------------------------------------------------------------------------
// Kosakata (P1.1)
// --------------------------------------------------------------------------------------
function parseLessonNumber(token: string | undefined): number {
  if (!(token && /^\d+$/.test(token)) || Number(token) < 1) {
    throw new UsageError('Nomor pelajaran harus angka bulat ≥ 1.');
  }
  return Number(token);
}

/** "せんせい | guru, dosen" -> { ja, idn }. Teks Jepang yang ditulis romaji dikonversi ke kana. */
function parseWordPair(parts: string[], usage: string): { ja: string; idn: string; converted: boolean } {
  const text = parts.join(' ');
  const sep = text.indexOf('|');
  if (sep < 0) throw new UsageError(`Pisahkan teks Jepang dan Indonesia dengan '|'. Pemakaian: ${usage}`);
  const rawJa = squash(text.slice(0, sep));
  const idn = squash(text.slice(sep + 1));
  const converted = rawJa !== '' && kana.isAscii(rawJa);
  const ja = converted ? kana.romajiToKana(rawJa) : rawJa;
  if (kana.canonJa(ja) === '') throw new UsageError('Teks Jepang tidak boleh kosong.');
  if (canonId(idn) === '') throw new UsageError('Teks Indonesia tidak boleh kosong.');
  return { ja, idn, converted };
}

const describe = (card: Card): string => `pelajaran ${card.lesson} no.${card.index} — ${card.ja} = ${card.idn}`;

/** Pesan galat repository sudah berbahasa Indonesia; bungkus supaya jenisnya seragam di PALETTE. */
function wrap<T>(fn: () => T): T {
  try {
    return fn();
  } catch (err) {
    if (err instanceof CardError || err instanceof DataError || err instanceof ImportError) throw new UsageError(err.message);
    throw err;
  }
}

registry.register({
  name: 'words',
  aliases: ['kata'],
  summary: 'Lihat kata: tanpa angka = daftar pelajaran, /words N = isi pelajaran N',
  usage: '/words [pelajaran]',
  group: 'Data',
  when: outsideQuiz,
  handler: (ctx, args) => {
    ctx.showWords(args.length === 0 ? null : parseLessonNumber(args[0]));
  },
});

registry.register({
  name: 'add',
  summary: 'Tambah kata ke pelajaran (romaji untuk teks Jepang otomatis jadi kana)',
  usage: '/add <pelajaran> <jepang> | <indonesia>',
  group: 'Data',
  when: outsideQuiz,
  handler: (ctx, args) => {
    const usage = '/add <pelajaran> <jepang> | <indonesia>';
    const lesson = parseLessonNumber(args[0]);
    const { ja, idn, converted } = parseWordPair(args.slice(1), usage);
    const card = wrap(() => addCard(ctx.app.db, makeCard(lesson, 0, ja, idn)));
    ctx.cardsChanged();
    ctx.log(`Ditambahkan: ${describe(card)}${converted ? '  (romaji → kana)' : ''}`);
  },
});

registry.register({
  name: 'edit',
  summary: 'Ubah kata buatan sendiri (nomor lihat di /words N)',
  usage: '/edit <pelajaran> <no> <jepang> | <indonesia>',
  group: 'Data',
  when: outsideQuiz,
  handler: (ctx, args) => {
    const usage = '/edit <pelajaran> <no> <jepang> | <indonesia>';
    const lesson = parseLessonNumber(args[0]);
    const index = parseLessonNumber(args[1]);
    const { ja, idn, converted } = parseWordPair(args.slice(2), usage);
    const card = wrap(() => updateCard(ctx.app.db, lesson, index, makeCard(lesson, index, ja, idn)));
    ctx.cardsChanged();
    ctx.log(`Diubah: ${describe(card)}${converted ? '  (romaji → kana)' : ''}`);
  },
});

registry.register({
  name: 'rm',
  aliases: ['del', 'hapus'],
  summary: 'Hapus kata buatan sendiri',
  usage: '/rm <pelajaran> <no>',
  group: 'Data',
  when: outsideQuiz,
  handler: (ctx, args) => {
    const lesson = parseLessonNumber(args[0]);
    const index = parseLessonNumber(args[1]);
    const card = wrap(() => deleteCard(ctx.app.db, lesson, index));
    ctx.cardsChanged();
    ctx.log(`Dihapus: ${describe(card)}`);
  },
});

// --------------------------------------------------------------------------------------
// Statistik (P1.5) & pengaturan
// --------------------------------------------------------------------------------------
registry.register({
  name: 'stats',
  aliases: ['statistik'],
  summary: 'Lihat statistik: total jawaban, kata lemah, sesi terakhir',
  group: 'Statistik',
  when: outsideQuiz,
  handler: (ctx) => ctx.showStats(),
});

registry.register({
  name: 'weak',
  summary: 'Lihat kata lemah (tanpa statistik lain)',
  usage: '/weak [N]',
  group: 'Statistik',
  when: outsideQuiz,
  handler: (ctx, args) => {
    const limit = args.length > 0 ? parseLessonNumber(args[0]) : 10;
    ctx.showWeak(limit);
  },
});

registry.register({
  name: 'history',
  summary: 'Lihat riwayat sesi quiz',
  usage: '/history [N]',
  group: 'Statistik',
  when: outsideQuiz,
  handler: (ctx, args) => {
    const limit = args.length > 0 ? parseLessonNumber(args[0]) : 10;
    ctx.showHistory(limit);
  },
});

registry.register({
  name: 'reset-stats',
  summary: 'Hapus semua statistik (kata lemah, sesi, riwayat)',
  group: 'Statistik',
  when: outsideQuiz,
  handler: (ctx) => {
    deleteAllStats(ctx.app.db);
    ctx.progress.refresh();
    ctx.log('Semua statistik telah dihapus.');
  },
});

registry.register({
  name: 'settings',
  summary: 'Tampilkan semua pengaturan',
  group: 'Pengaturan',
  when: outsideQuiz,
  handler: (ctx) => ctx.showSettings(),
});

// --- Grammar Engine (P2) ---

registry.register({
  name: 'patterns',
  summary: 'Daftar pola grammar, atau detail satu pola',
  usage: '/patterns [id-pola]',
  group: 'Grammar',
  aliases: ['pola'],
  when: outsideQuiz,
  handler: (ctx, args) => {
    const patterns = loadGrammar(ctx.app.db);
    const { patternId } = args[0] ? parseGrammarArgs([args[0]], patterns) : { patternId: undefined };
    ctx.openGrammar('patterns', { patternId });
  },
  subcommands: grammar.GRAMMAR_SEED.map((pattern) => ({
    name: pattern.id,
    summary: pattern.title,
    usage: `/patterns ${pattern.id}`,
    handler: (ctx: CliCtx) => ctx.openGrammar('patterns', { patternId: pattern.id }),
  })),
});

registry.register({
  name: 'build',
  summary: 'Latihan susun kalimat dari potongan kata',
  usage: '/build [id-pola] [jumlah]',
  group: 'Grammar',
  aliases: ['susun'],
  when: outsideQuiz,
  handler: (ctx, args) => {
    ctx.openGrammar('build', parseGrammarArgs(args, loadGrammar(ctx.app.db)));
  },
  subcommands: [
    {
      name: 'hint',
      aliases: ['petunjuk'],
      summary: 'Tandai potongan berikutnya yang benar',
      when: onlyInBuild,
      handler: (ctx) => {
        requireBuild(ctx).hint();
        ctx.log('Petunjuk ditampilkan.');
      },
    },
    {
      name: 'skip',
      aliases: ['lewati'],
      summary: 'Lewati kalimat ini',
      when: onlyInBuild,
      handler: (ctx) => {
        requireBuild(ctx).skip();
      },
    },
    {
      name: 'undo',
      summary: 'Batalkan potongan terakhir',
      when: onlyInBuild,
      handler: (ctx) => {
        requireBuild(ctx).undo();
      },
    },
    {
      name: 'clear',
      aliases: ['kosongkan'],
      summary: 'Kosongkan susunan kalimat',
      when: onlyInBuild,
      handler: (ctx) => {
        requireBuild(ctx).clear();
      },
    },
  ],
});

registry.register({
  name: 'translate',
  summary: 'Latihan terjemahan kalimat (id-ja atau ja-id)',
  usage: '/translate [id-ja|ja-id] [id-pola] [jumlah] [--cooked]',
  group: 'Grammar',
  aliases: ['terjemah'],
  when: outsideQuiz,
  handler: (ctx, args) => {
    const first = args[0]?.toLowerCase();
    const direction = first === 'ja-id' ? 'ja-id' : 'id-ja';
    const rest = first === 'id-ja' || first === 'ja-id' ? args.slice(1) : args;
    const params = parseGrammarArgs(rest, loadGrammar(ctx.app.db));
    ctx.openGrammar('translate', { ...params, direction });
  },
});

registry.register({
  name: 'gstats',
  summary: 'Statistik grammar: akurasi per pola dan kesalahan terakhir',
  group: 'Grammar',
  aliases: ['grammar-stats'],
  when: outsideQuiz,
  handler: (ctx) => ctx.openGrammar('gstats'),
});

// --------------------------------------------------------------------------------------
// Import/export (P4.1) & backup (P4.4)
// --------------------------------------------------------------------------------------
registry.register({
  name: 'import',
  summary: 'Impor deck kosakata kustom (folder berisi kosakata.csv) dan gabungkan ke database',
  usage: '/import <folder>',
  group: 'Data',
  when: outsideQuiz,
  handler: (ctx, args) => {
    if (args.length === 0) throw new UsageError('Pemakaian: /import <folder>');
    const path = args.join(' ');
    if (!existsSync(path)) throw new UsageError(`Folder tidak ditemukan: ${path}`);
    const deck = wrap(() => loadDeck(path));
    importDeck(ctx.app.db, deck);
    ctx.cardsChanged();
    ctx.log(`Diimpor: ${deckSize(deck)} kata dari ${path}`);
  },
});

registry.register({
  name: 'export',
  summary: 'Ekspor progres (statistik kata/grammar, sesi quiz, pengaturan) ke CSV/JSON',
  usage: '/export [folder]',
  group: 'Backup',
  when: outsideQuiz,
  handler: (ctx, args) => {
    const dir = args.length > 0 ? args.join(' ') : join(resolveHome(), 'exports', new Date().toISOString().replace(/[:.]/g, '-'));
    const manifest = exportProgress(ctx.app.db, dir);
    ctx.log(
      `Diekspor ke ${dir}: ${manifest.counts.wordStats} statistik kata, ${manifest.counts.grammarStats} statistik grammar, ` +
        `${manifest.counts.quizSessions} sesi quiz, ${manifest.counts.grammarMistakes} kesalahan grammar.`,
    );
  },
});

registry.register({
  name: 'import-progress',
  summary: 'Gabungkan progres dari folder hasil /export (upsert, tidak menimpa data lain)',
  usage: '/import-progress <folder>',
  group: 'Backup',
  when: outsideQuiz,
  handler: (ctx, args) => {
    if (args.length === 0) throw new UsageError('Pemakaian: /import-progress <folder>');
    const dir = args.join(' ');
    const summary = wrap(() => importProgress(ctx.app.db, dir));
    ctx.progress.refresh();
    ctx.log(
      `Digabungkan dari ${dir}: ${summary.wordStats} statistik kata, ${summary.grammarStats} statistik grammar, ` +
        `${summary.quizSessions} sesi quiz baru, ${summary.grammarMistakes} kesalahan grammar baru.`,
    );
  },
});

registry.register({
  name: 'backup',
  summary: 'Salin file database saat ini ke folder backup',
  usage: '/backup [folder]',
  group: 'Backup',
  when: outsideQuiz,
  handler: (ctx, args) => {
    const dir = args.length > 0 ? args.join(' ') : join(resolveHome(), 'backups');
    const target = backupDatabaseFile(ctx.app.db, resolveDbPath(), dir);
    ctx.log(`Database disalin ke: ${target}`);
  },
});

registry.register({
  name: 'restore',
  summary: 'Pulihkan database dari file backup (lihat pesan untuk cara restart)',
  usage: '/restore <file-backup>',
  group: 'Backup',
  when: outsideQuiz,
  handler: (ctx, args) => {
    if (args.length === 0) throw new UsageError('Pemakaian: /restore <file-backup>');
    ctx.log(
      `Database sedang dipakai dan tidak bisa dipulihkan sambil berjalan. Keluar lalu jalankan: japanize --restore ${args.join(' ')}`,
    );
  },
});

registry.register({
  name: 'clear',
  summary: 'Bersihkan log layar',
  group: 'Sistem',
  when: outsideQuiz,
  handler: (ctx) => ctx.setScreen('dashboard'),
});

registry.register({
  name: 'exit',
  summary: 'Keluar dari japanize',
  group: 'Sistem',
  aliases: ['quit', 'q'],
  handler: (ctx) => ctx.exit(),
});
