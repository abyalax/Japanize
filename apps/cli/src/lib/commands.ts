/**
 * Daftar perintah command palette.
 * Pola dari @japanize/shared CommandRegistry, analog kosakata/shell/commands/*.py.
 *
 * P1: /quiz, /retry, /words, /add, /edit, /rm, /stats, /set sudah jalan.
 * P4.1/P4.4: /import, /export, /import-progress, /backup, /restore.
 */

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  buildQuestions,
  canonId,
  DataError,
  kana,
  loadDeck,
  makeCard,
  type Question,
  type QuizConfig,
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
  DIRECTION_LABEL,
  deckSize,
  lessonNumbers,
  MODE_LABEL,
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
  /** muat ulang data kosakata dari disk */
  reloadDeck: () => void;
  /** kontrol quiz yang sedang berjalan (hanya aktif saat di layar Quiz) */
  quiz: React.MutableRefObject<QuizControls>;
  /** screen saat ini (untuk filtering command palette) */
  currentScreen: Screen;
}

export const registry = new CommandRegistry<CliCtx>();

registry.register({
  name: 'data',
  summary: 'Tampilkan atau set folder data kosakata',
  usage: '/data [folder]',
  group: 'Data',
  when: (ctx) => ctx.currentScreen !== 'quiz',
  handler: (ctx, args) => {
    if (args.length === 0) {
      const dir = ctx.app.dataDir;
      ctx.log(dir ? `Folder data: ${dir}` : 'Belum ada folder data. Set env JAPANIZE_DATA atau gunakan /data <folder>.');
      return;
    }
    const folder = args.join(' ');
    if (!existsSync(folder)) throw new UsageError(`Folder tidak ditemukan: ${folder}`);
    const db = ctx.app.db;
    const settings = loadSettings(db);
    saveSettings(db, { ...settings, dataDir: folder });
    ctx.log(`Folder data diubah: ${settings.dataDir || '(default)'} → ${folder}`);
    ctx.reloadDeck();
  },
});

registry.register({
  name: 'lessons',
  summary: 'Lihat atau set pelajaran aktif',
  usage: '/lessons [spec]',
  group: 'Data',
  when: (ctx) => ctx.currentScreen !== 'quiz',
  handler: (ctx, args) => {
    if (args.length === 0) {
      const deck = ctx.app.deck;
      if (!deck) {
        ctx.log('Deck belum termuat. Cek /data.');
        return;
      }
      const numbers = lessonNumbers(deck);
      ctx.log(`${numbers.length} pelajaran, ${deckSize(deck)} kata total: ${numbers.join(', ')}`);
      return;
    }
    const db = ctx.app.db;
    const settings = loadSettings(db);
    const available = ctx.app.deck ? lessonNumbers(ctx.app.deck) : [];
    const parsed = parseLessons(args.join(' '), available);
    const formatted = parsed === null ? 'all' : parsed.join(',');
    saveSettings(db, { ...settings, lessons: formatted });
    ctx.log(`Pelajaran aktif diubah: ${settings.lessons} → ${formatted}`);
  },
});

registry.register({
  name: 'search',
  summary: 'Cari kata lintas Indonesia/Jepang/romaji',
  usage: '/search <kata>',
  group: 'Data',
  when: (ctx) => ctx.currentScreen !== 'quiz',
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
  when: (ctx) => ctx.currentScreen !== 'quiz',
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
  when: (ctx) => ctx.currentScreen !== 'quiz',
  handler: (ctx) => {
    ctx.reloadDeck();
    ctx.log('Data dimuat ulang dari disk.');
  },
});

registry.register({
  name: 'version',
  summary: 'Tampilkan versi japanize',
  group: 'Sistem',
  when: (ctx) => ctx.currentScreen !== 'quiz',
  handler: (ctx) => {
    ctx.log('japanize v0.1.0');
  },
});

registry.register({
  name: 'help',
  summary: 'Tampilkan daftar perintah atau detail satu perintah',
  usage: '/help [command]',
  group: 'Sistem',
  aliases: ['?'],
  when: (ctx) => ctx.currentScreen !== 'quiz',
  handler: (ctx, args) => {
    if (args.length === 0) {
      ctx.setScreen('help');
      return;
    }
    const cmdName = args[0].toLowerCase().replace('/', '');
    const cmd = registry.commands().find((c) => c.name === cmdName || c.aliases.includes(cmdName));
    if (!cmd) {
      ctx.log(`Perintah tidak dikenal: ${cmdName}. Ketik /help untuk daftar.`);
      return;
    }
    ctx.log(`${cmd.usage} — ${cmd.summary}`);
    if (cmd.aliases.length > 0) ctx.log(`Alias: ${cmd.aliases.join(', ')}`);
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
  const questions = buildQuestions(cards, config, ctx.progress.stats);
  ctx.startQuiz(config, questions);
}

registry.register({
  name: 'quiz',
  aliases: ['start', 'mulai'],
  summary: 'Mulai quiz dengan pengaturan aktif (bisa di-override)',
  usage: '/quiz [pelajaran] [-d arah] [-l pelajaran] [-m mode] [-n jumlah] [--weak | --due]',
  group: 'Quiz',
  when: (ctx) => ctx.currentScreen !== 'quiz',
  handler: (ctx, args) => startQuizFromArgs(ctx, args),
});

registry.register({
  name: 'due',
  aliases: ['jatuh-tempo'],
  summary: 'Ulangi kata yang jatuh tempo menurut jadwal SRS (paling terlambat dulu)',
  usage: '/due [pelajaran] [-d arah] [-m mode] [-n jumlah]',
  group: 'Quiz',
  when: (ctx) => ctx.currentScreen !== 'quiz',
  handler: (ctx, args) => startQuizFromArgs(ctx, [...args, '--due']),
});

registry.register({
  name: 'retry',
  aliases: ['ulang'],
  summary: 'Ulangi kata yang salah dari quiz terakhir',
  group: 'Quiz',
  when: (ctx) => ctx.currentScreen !== 'quiz',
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
registry.register({
  name: 'hint',
  aliases: ['petunjuk'],
  summary: 'Tampilkan hint untuk soal aktif',
  group: 'Quiz',
  when: (ctx) => ctx.currentScreen === 'quiz',
  handler: (ctx) => {
    if (!ctx.quiz.current.isQuizActive()) {
      throw new UsageError('Perintah ini hanya bisa digunakan saat quiz sedang berjalan.');
    }
    if (ctx.quiz.current.isPaused()) {
      throw new UsageError('Quiz sedang di-pause. Gunakan /resume untuk melanjutkan.');
    }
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
  when: (ctx) => ctx.currentScreen === 'quiz',
  handler: (ctx) => {
    if (!ctx.quiz.current.isQuizActive()) {
      throw new UsageError('Perintah ini hanya bisa digunakan saat quiz sedang berjalan.');
    }
    if (ctx.quiz.current.isPaused()) {
      throw new UsageError('Quiz sedang di-pause. Gunakan /resume untuk melanjutkan.');
    }
    ctx.quiz.current.skip();
    ctx.log('Soal dilewati.');
  },
});

registry.register({
  name: 'stop',
  aliases: ['selesai', 'berhenti'],
  summary: 'Hentikan quiz dan lihat ringkasan',
  group: 'Quiz',
  when: (ctx) => ctx.currentScreen === 'quiz',
  handler: (ctx) => {
    if (!ctx.quiz.current.isQuizActive()) {
      throw new UsageError('Perintah ini hanya bisa digunakan saat quiz sedang berjalan.');
    }
    ctx.quiz.current.stop();
    ctx.log('Quiz dihentikan.');
  },
});

registry.register({
  name: 'pause',
  aliases: ['jeda'],
  summary: 'Pause quiz (bekukan timer dan state)',
  group: 'Quiz',
  when: (ctx) => ctx.currentScreen === 'quiz',
  handler: (ctx) => {
    if (!ctx.quiz.current.isQuizActive()) {
      throw new UsageError('Perintah ini hanya bisa digunakan saat quiz sedang berjalan.');
    }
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
  when: (ctx) => ctx.currentScreen === 'quiz',
  handler: (ctx) => {
    if (!ctx.quiz.current.isQuizActive()) {
      throw new UsageError('Perintah ini hanya bisa digunakan saat quiz sedang berjalan.');
    }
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

/** Pesan galat repository sudah berbahasa Indonesia; bungkus supaya jenisnya seragam di palette. */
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
  when: (ctx) => ctx.currentScreen !== 'quiz',
  handler: (ctx, args) => {
    ctx.showWords(args.length === 0 ? null : parseLessonNumber(args[0]));
  },
});

registry.register({
  name: 'add',
  summary: 'Tambah kata ke pelajaran (romaji untuk teks Jepang otomatis jadi kana)',
  usage: '/add <pelajaran> <jepang> | <indonesia>',
  group: 'Data',
  when: (ctx) => ctx.currentScreen !== 'quiz',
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
  when: (ctx) => ctx.currentScreen !== 'quiz',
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
  when: (ctx) => ctx.currentScreen !== 'quiz',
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
  when: (ctx) => ctx.currentScreen !== 'quiz',
  handler: (ctx) => ctx.showStats(),
});

registry.register({
  name: 'weak',
  summary: 'Lihat kata lemah (tanpa statistik lain)',
  usage: '/weak [N]',
  group: 'Statistik',
  when: (ctx) => ctx.currentScreen !== 'quiz',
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
  when: (ctx) => ctx.currentScreen !== 'quiz',
  handler: (ctx, args) => {
    const limit = args.length > 0 ? parseLessonNumber(args[0]) : 10;
    ctx.showHistory(limit);
  },
});

registry.register({
  name: 'reset-stats',
  summary: 'Hapus semua statistik (kata lemah, sesi, riwayat)',
  group: 'Statistik',
  when: (ctx) => ctx.currentScreen !== 'quiz',
  handler: (ctx) => {
    deleteAllStats(ctx.app.db);
    ctx.progress.refresh();
    ctx.log('Semua statistik telah dihapus.');
  },
});

// --------------------------------------------------------------------------------------
// Pengaturan (P1.2)
// --------------------------------------------------------------------------------------
registry.register({
  name: 'switch',
  summary: 'Balik arah terjemahan (id-ja ⇄ ja-id)',
  group: 'Pengaturan',
  when: (ctx) => ctx.currentScreen !== 'quiz',
  handler: (ctx) => {
    const db = ctx.app.db;
    const settings = loadSettings(db);
    const newDirection: Settings['direction'] = settings.direction === 'id-ja' ? 'ja-id' : 'id-ja';
    saveSettings(db, { ...settings, direction: newDirection });
    ctx.log(`Arah diubah: ${DIRECTION_LABEL[settings.direction]} → ${DIRECTION_LABEL[newDirection]}`);
  },
});

registry.register({
  name: 'direction',
  summary: 'Set arah terjemahan default',
  usage: '/direction [id-ja|ja-id|mixed]',
  group: 'Pengaturan',
  when: (ctx) => ctx.currentScreen !== 'quiz',
  handler: (ctx, args) => {
    if (args.length === 0) {
      const settings = loadSettings(ctx.app.db);
      ctx.log(`Arah saat ini: ${settings.direction} (${DIRECTION_LABEL[settings.direction]})`);
      return;
    }
    const db = ctx.app.db;
    const settings = loadSettings(db);
    const newDirection = normalizeDirection(args[0]);
    saveSettings(db, { ...settings, direction: newDirection });
    ctx.log(`Arah diubah: ${DIRECTION_LABEL[settings.direction]} → ${DIRECTION_LABEL[newDirection]}`);
  },
});

registry.register({
  name: 'mode',
  summary: 'Set mode quiz default',
  usage: '/mode [type|choice|flash]',
  group: 'Pengaturan',
  when: (ctx) => ctx.currentScreen !== 'quiz',
  handler: (ctx, args) => {
    if (args.length === 0) {
      const settings = loadSettings(ctx.app.db);
      ctx.log(`Mode saat ini: ${settings.mode} (${MODE_LABEL[settings.mode]})`);
      return;
    }
    const db = ctx.app.db;
    const settings = loadSettings(db);
    const newMode = normalizeMode(args[0]);
    saveSettings(db, { ...settings, mode: newMode });
    ctx.log(`Mode diubah: ${MODE_LABEL[settings.mode]} → ${MODE_LABEL[newMode]}`);
  },
});

registry.register({
  name: 'count',
  summary: 'Set jumlah soal default (0 = semua)',
  usage: '/count [N|all]',
  group: 'Pengaturan',
  when: (ctx) => ctx.currentScreen !== 'quiz',
  handler: (ctx, args) => {
    if (args.length === 0) {
      const settings = loadSettings(ctx.app.db);
      ctx.log(`Jumlah soal saat ini: ${settings.count === 0 ? 'semua' : settings.count}`);
      return;
    }
    const db = ctx.app.db;
    const settings = loadSettings(db);
    const text = args[0].trim().toLowerCase();
    const newCount = text === 'all' || text === 'semua' ? 0 : parseLessonNumber(args[0]);
    saveSettings(db, { ...settings, count: newCount });
    ctx.log(`Jumlah soal diubah: ${settings.count === 0 ? 'semua' : settings.count} → ${newCount === 0 ? 'semua' : newCount}`);
  },
});

registry.register({
  name: 'set',
  summary: 'Set pengaturan: dataDir, direction, lessons, mode, count, shuffle, typo, hints, strict, choices, timer, sound, audio',
  usage: '/set <kunci> <nilai>',
  group: 'Pengaturan',
  when: (ctx) => ctx.currentScreen !== 'quiz',
  handler: (ctx, args) => {
    if (args.length < 2) throw new UsageError('Pemakaian: /set <kunci> <nilai>');
    const db = ctx.app.db;
    const settings = loadSettings(db);
    const key = args[0];
    const value = args.slice(1).join(' ');

    const updated: Partial<Settings> = { ...settings };

    switch (key) {
      case 'dataDir':
        updated.dataDir = value;
        break;
      case 'direction':
        updated.direction = normalizeDirection(value);
        break;
      case 'lessons':
        updated.lessons = value;
        break;
      case 'mode':
        updated.mode = normalizeMode(value);
        break;
      case 'count':
        updated.count = value === 'all' || value === 'semua' ? 0 : parseLessonNumber(value);
        break;
      case 'shuffle':
        updated.shuffle = value === 'true' || value === '1' || value === 'on';
        break;
      case 'typo':
        updated.typo = value === 'true' || value === '1' || value === 'on';
        break;
      case 'hints':
        updated.hints = value === 'true' || value === '1' || value === 'on';
        break;
      case 'strict':
        updated.strict = value === 'true' || value === '1' || value === 'on';
        break;
      case 'choices':
        updated.choices = parseLessonNumber(value);
        break;
      case 'timer':
        updated.timer = value === 'true' || value === '1' || value === 'on';
        break;
      case 'sound':
        updated.sound = value === 'true' || value === '1' || value === 'on';
        break;
      case 'audio':
        updated.audio = value === 'true' || value === '1' || value === 'on';
        break;
      default:
        throw new UsageError(
          `Kunci tidak dikenal: ${key}. Kunci tersedia: dataDir, direction, lessons, mode, count, shuffle, typo, hints, strict, choices, timer, sound, audio`,
        );
    }

    saveSettings(db, updated as Settings);
    ctx.log(`${key} diubah: ${String(settings[key as keyof Settings])} → ${value}`);
  },
});

registry.register({
  name: 'settings',
  summary: 'Tampilkan semua pengaturan',
  group: 'Pengaturan',
  when: (ctx) => ctx.currentScreen !== 'quiz',
  handler: (ctx) => ctx.showSettings(),
});

// --- Grammar Engine (P2) ---

registry.register({
  name: 'patterns',
  summary: 'Daftar pola grammar, atau detail satu pola',
  usage: '/patterns [id-pola]',
  group: 'Grammar',
  aliases: ['pola'],
  when: (ctx) => ctx.currentScreen !== 'quiz',
  handler: (ctx, args) => {
    const patterns = loadGrammar(ctx.app.db);
    const { patternId } = args[0] ? parseGrammarArgs([args[0]], patterns) : { patternId: undefined };
    ctx.openGrammar('patterns', { patternId });
  },
});

registry.register({
  name: 'build',
  summary: 'Latihan susun kalimat dari potongan kata',
  usage: '/build [id-pola] [jumlah]',
  group: 'Grammar',
  aliases: ['susun'],
  when: (ctx) => ctx.currentScreen !== 'quiz',
  handler: (ctx, args) => {
    ctx.openGrammar('build', parseGrammarArgs(args, loadGrammar(ctx.app.db)));
  },
});

registry.register({
  name: 'translate',
  summary: 'Latihan terjemahan kalimat (id-ja atau ja-id)',
  usage: '/translate [id-ja|ja-id] [id-pola] [jumlah] [--cooked]',
  group: 'Grammar',
  aliases: ['terjemah'],
  when: (ctx) => ctx.currentScreen !== 'quiz',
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
  when: (ctx) => ctx.currentScreen !== 'quiz',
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
  when: (ctx) => ctx.currentScreen !== 'quiz',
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
  when: (ctx) => ctx.currentScreen !== 'quiz',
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
  when: (ctx) => ctx.currentScreen !== 'quiz',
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
  when: (ctx) => ctx.currentScreen !== 'quiz',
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
  when: (ctx) => ctx.currentScreen !== 'quiz',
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
  when: (ctx) => ctx.currentScreen !== 'quiz',
  handler: (ctx) => ctx.setScreen('dashboard'),
});

registry.register({
  name: 'exit',
  summary: 'Keluar dari japanize',
  group: 'Sistem',
  aliases: ['quit', 'q'],
  handler: (ctx) => ctx.exit(),
});
