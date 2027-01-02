import { detectLocale, systemLanguages } from '@japanize/i18n';
/**
 * Tipe domain inti kosakata, dipakai lintas apps/cli, apps/web, dan packages/*.
 * Padanan dari kosakata/core/models.py (Card, Deck, Problem) + core/config.py (Settings).
 */

export interface Card {
  lesson: number;
  /** nomor urut (1-based) di dalam pelajaran */
  index: number;
  /** teks Jepang, spasi sudah dirapikan, placeholder ～ dipertahankan */
  ja: string;
  /** teks Indonesia */
  idn: string;
  /** bentuk jawaban Jepang yang diterima (termasuk bentuk sopan) */
  jaVariants: readonly string[];
  /** bentuk jawaban Indonesia yang diterima (dipisah koma) */
  idVariants: readonly string[];
  /** arti bahasa Inggris (kolom `arti_en`); kosong bila belum diisi */
  en?: string;
  /** bentuk jawaban Inggris yang diterima (dipisah koma) */
  enVariants?: readonly string[];
}

/** Kunci stabil untuk statistik per kata (tidak bergantung nomor urut). */
export function cardKey(card: Card): string {
  return `${card.lesson}|${card.ja.replace(/\s+/g, '')}`;
}

/** Asal kartu di database: dari file markdown (`deck`) atau ditambah pengguna lewat /add (`user`). */
export type CardSource = 'deck' | 'user';

export interface Problem {
  lesson: number;
  jaCount: number;
  idCount: number;
  message: string;
}

export interface Deck {
  root: string | null;
  csvFile: string | null;
  lessons: Map<number, Card[]>;
  problems: Problem[];
}

export function lessonNumbers(deck: Deck): number[] {
  return [...deck.lessons.keys()].sort((a, b) => a - b);
}

export function skippedLessons(deck: Deck): number[] {
  const have = new Set(deck.lessons.keys());
  const probleman = new Set(deck.problems.map((p) => p.lesson));
  return [...probleman].filter((n) => !have.has(n)).sort((a, b) => a - b);
}

export function deckCards(deck: Deck, selection?: Iterable<number>): Card[] {
  const numbers = selection ? lessonNumbers(deck).filter((n) => new Set(selection).has(n)) : lessonNumbers(deck);
  return numbers.flatMap((n) => deck.lessons.get(n) ?? []);
}

export function deckSize(deck: Deck): number {
  let total = 0;
  for (const cards of deck.lessons.values()) total += cards.length;
  return total;
}

/** Arah quiz: `meaning-ja` = arti -> Jepang, `ja-meaning` = Jepang -> arti. Arti mengikuti locale. */
export type Direction = 'meaning-ja' | 'ja-meaning' | 'mixed';
export type Mode = 'type' | 'choice' | 'flash';
export type Theme = 'default' | 'colorize' | 'agentic';
export type Locale = 'id' | 'en';

export interface Settings {
  dataDir: string;
  direction: Direction;
  /** "all" atau format "1-3,5" — lihat validation/parseLessons */
  lessons: string;
  mode: Mode;
  /** 0 = semua kata */
  count: number;
  shuffle: boolean;
  typo: boolean;
  hints: boolean;
  strict: boolean;
  choices: number;
  /** toggle pencatatan waktu per soal */
  timer: boolean;
  /** efek suara (benar/salah, pindah layar) — P3.2 */
  sound: boolean;
  /** pelafalan kata lewat OS audio player — P3.1 */
  audio: boolean;
  /** sembunyikan semua romaji di TUI (toggle Ctrl+R) */
  hideRomaji: boolean;
  /** tema TUI (default, colorize, agentic) */
  theme: Theme;
  /** bahasa antarmuka (id, en) */
  locale: Locale;
}

export const DEFAULT_SETTINGS: Settings = {
  dataDir: 'data',
  direction: 'meaning-ja',
  lessons: 'all',
  mode: 'type',
  count: 0,
  shuffle: true,
  typo: true,
  hints: true,
  strict: true,
  choices: 4,
  timer: true,
  sound: true,
  audio: true,
  hideRomaji: false,
  theme: 'default',
  locale: detectLocale(systemLanguages()),
};

// --- P1 (Learning Engine) ---

export type Verdict = 'correct' | 'close' | 'wrong' | 'skipped';

export interface QuizAnswer {
  cardKey: string;
  verdict: Verdict;
  givenText: string;
  seconds: number;
  hintsUsed: number;
  points: number;
  answeredAt: string; // ISO timestamp
}

export interface QuizSessionSummary {
  total: number;
  correct: number;
  close: number;
  wrong: number;
  skipped: number;
  points: number;
  accuracy: number; // 0..100
  seconds: number;
  /** rata-rata detik per soal */
  average: number;
  bestStreak: number;
}

// --- P3 (SRS) — penjadwalan di packages/core/src/srs ---
export interface WordStat {
  cardKey: string;
  seen: number;
  correct: number;
  lastSeenAt: string | null;
  /** due date SRS (ISO); null = belum pernah dijadwalkan */
  dueAt: string | null;
  /** easiness factor SM-2 (awal 2.5, minimum 1.3) */
  ease: number;
  /** interval terakhir dalam hari */
  intervalDays: number;
  /** jumlah ulangan lulus berturut-turut (direset saat lapse) */
  reps: number;
}

export interface AnswerRecord {
  cardKey: string;
  verdict: Verdict;
  points: number;
  answeredAt: string;
}

export interface QuizSessionRecord {
  startedAt: string;
  finishedAt: string;
  direction: Direction;
  mode: Mode;
  /** pilihan pelajaran dalam format shared/formatLessons ("all", "1-3,5") */
  lessons: string;
  summary: QuizSessionSummary;
  /** satu baris per kata yang dijawab */
  answers: readonly QuizAnswer[];
  /** baris word_stats yang berubah selama sesi (lihat StatsStore.drainDirty) */
  wordStats: readonly WordStat[];
}

export interface StoredQuizSession {
  id: number;
  startedAt: string;
  finishedAt: string | null;
  direction: Direction;
  mode: Mode;
  lessons: string;
  summary: QuizSessionSummary | null;
}

/** Log percobaan grammar untuk dashboard (P7.5.2) */
export interface GrammarAttempt {
  patternId: string;
  exampleId: string;
  exercise: string;
  verdict: string;
  at: string;
}
