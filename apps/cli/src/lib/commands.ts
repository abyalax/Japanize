/**
 * Daftar perintah command palette.
 * Pola dari @japanize/shared CommandRegistry, analog kosakata/shell/commands/*.py.
 *
 * P1: /quiz, /retry, /words, /add, /edit, /rm, /stats sudah jalan. /set masih stub (belum masuk P1).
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
  deleteCard,
  exportProgress,
  getCards,
  getLessonNumbers,
  ImportError,
  importDeck,
  importProgress,
  loadSettings,
  updateCard,
} from '@japanize/database';
import type { ProgressState } from '@japanize/hooks';
import { type Card, CommandRegistry, deckSize, lessonNumbers } from '@japanize/shared';
import { type AppContext, resolveDbPath, resolveHome } from './db.js';
import { type GrammarParams, loadGrammar, parseGrammarArgs } from './grammar.js';
import { parseQuizArgs, retryQuestions, UsageError } from './quiz.js';

export type GrammarScreen = 'patterns' | 'build' | 'translate' | 'gstats';
export type Screen = 'dashboard' | 'help' | 'quiz' | 'words' | 'stats' | GrammarScreen;

export interface LastQuiz {
  /** soal yang salah/dilewati pada quiz terakhir */
  wrong: Question[];
  config: QuizConfig;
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
}

export const registry = new CommandRegistry<CliCtx>();

registry.register({
  name: 'help',
  summary: 'Tampilkan daftar perintah',
  group: 'Sistem',
  aliases: ['?'],
  handler: (ctx) => ctx.setScreen('help'),
});

registry.register({
  name: 'data',
  summary: 'Tampilkan folder data kosakata yang sedang dipakai',
  usage: '/data',
  group: 'Data',
  handler: (ctx) => {
    const dir = ctx.app.dataDir;
    ctx.log(dir ? `Folder data: ${dir}` : 'Belum ada folder data. Set env JAPANIZE_DATA.');
  },
});

registry.register({
  name: 'lessons',
  summary: 'Lihat daftar pelajaran yang termuat',
  usage: '/lessons',
  group: 'Data',
  handler: (ctx) => {
    // deck dimuat di App.tsx lewat useVocabulary dan disimpan di ctx.app — lihat App.tsx
    const deck = ctx.app.deck;
    if (!deck) {
      ctx.log('Deck belum termuat. Cek /data.');
      return;
    }
    const numbers = lessonNumbers(deck);
    ctx.log(`${numbers.length} pelajaran, ${deckSize(deck)} kata total: ${numbers.join(', ')}`);
  },
});

// --------------------------------------------------------------------------------------
// Quiz (P1.3 / P1.4)
// --------------------------------------------------------------------------------------
registry.register({
  name: 'quiz',
  aliases: ['start', 'mulai'],
  summary: 'Mulai quiz dengan pengaturan aktif (bisa di-override)',
  usage: '/quiz [pelajaran] [-d arah] [-l pelajaran] [-m mode] [-n jumlah] [--weak]',
  group: 'Quiz',
  handler: (ctx, args) => {
    const db = ctx.app.db;
    const cards = getCards(db);
    if (cards.length === 0) {
      throw new UsageError('Belum ada kata. Set JAPANIZE_DATA ke folder data atau tambah dengan /add.');
    }
    const config = parseQuizArgs(args, loadSettings(db), getLessonNumbers(db));
    const questions = buildQuestions(cards, config, ctx.progress.stats);
    ctx.startQuiz(config, questions);
  },
});

registry.register({
  name: 'retry',
  aliases: ['ulang'],
  summary: 'Ulangi kata yang salah dari quiz terakhir',
  group: 'Quiz',
  handler: (ctx) => {
    const last = ctx.lastQuiz();
    if (!last || last.wrong.length === 0) {
      throw new UsageError('Belum ada kata salah dari quiz terakhir. Jalankan /quiz dulu.');
    }
    ctx.startQuiz(last.config, retryQuestions(last.wrong, last.config));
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
  handler: (ctx, args) => {
    ctx.showWords(args.length === 0 ? null : parseLessonNumber(args[0]));
  },
});

registry.register({
  name: 'add',
  summary: 'Tambah kata ke pelajaran (romaji untuk teks Jepang otomatis jadi kana)',
  usage: '/add <pelajaran> <jepang> | <indonesia>',
  group: 'Data',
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
  handler: (ctx) => ctx.showStats(),
});

registry.register({
  name: 'set',
  summary: 'Ubah pengaturan (belum tersedia)',
  usage: '/set <kunci> <nilai>',
  group: 'Pengaturan',
  handler: (ctx) => ctx.log('/set belum tersedia — lihat TODO.md.'),
});

// --- Grammar Engine (P2) ---

registry.register({
  name: 'patterns',
  summary: 'Daftar pola grammar, atau detail satu pola',
  usage: '/patterns [id-pola]',
  group: 'Grammar',
  aliases: ['pola'],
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
  handler: (ctx, args) => {
    ctx.openGrammar('build', parseGrammarArgs(args, loadGrammar(ctx.app.db)));
  },
});

registry.register({
  name: 'translate',
  summary: 'Latihan terjemahan kalimat (id-ja atau ja-id)',
  usage: '/translate [id-ja|ja-id] [id-pola] [jumlah]',
  group: 'Grammar',
  aliases: ['terjemah'],
  handler: (ctx, args) => {
    const first = args[0]?.toLowerCase();
    const direction = first === 'ja-id' ? 'ja-id' : 'id-ja';
    const rest = first === 'id-ja' || first === 'ja-id' ? args.slice(1) : args;
    ctx.openGrammar('translate', { ...parseGrammarArgs(rest, loadGrammar(ctx.app.db)), direction });
  },
});

registry.register({
  name: 'gstats',
  summary: 'Statistik grammar: akurasi per pola dan kesalahan terakhir',
  group: 'Grammar',
  aliases: ['grammar-stats'],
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
  handler: (ctx) => ctx.setScreen('dashboard'),
});

registry.register({
  name: 'exit',
  summary: 'Keluar dari japanize',
  group: 'Sistem',
  aliases: ['quit', 'q'],
  handler: (ctx) => ctx.exit(),
});
