import type { DateRange } from '../model/period';

/**
 * Port kecil, opsional, diimplementasikan di apps/cli (adapter). Paket ini tidak pernah membaca
 * fs/SQLite langsung — lihat docs/dashboard/dashboard-plan.md §6.1-6.2.
 */
export interface ProfileSource {
  profile(): { displayName: string; handle?: string; level?: string };
}

export interface DailyActivity {
  /** tanggal lokal "YYYY-MM-DD" */
  date: string;
  /** 'lesson' | 'grammar' | ... */
  track: string;
  answers: number;
  correct: number;
  seconds: number;
}

export interface AnswerSpeedSample {
  seconds: number;
  correct: boolean;
  hints: number;
}

export interface ActivitySource {
  activity(range: DateRange): DailyActivity[];
  answerSpeed?(range: DateRange): AnswerSpeedSample[];
}

export interface SessionRecord {
  id: string;
  startedAt: string;
  deckLabel: string;
  /** 'type' | 'choice' | 'flash' */
  mode: string;
  total: number;
  correct: number;
  activeSeconds: number;
}

export interface SessionSource {
  sessions(opts: { limit: number; offset: number }): SessionRecord[];
  count(): number;
  /** opsional: isi satu sesi untuk layar detail */
  answers?(sessionId: string): { label: string; hint?: string; verdict: string; seconds: number }[];
}

export interface DeckStat {
  id: string;
  /** adapter jatuh ke "Lesson N" bila belum ada nama kurikulum */
  label: string;
  cards: number;
  started: number;
  mastered: number;
  answers: number;
  correct: number;
}

export interface WeakItem {
  label: string;
  hint?: string;
  seen: number;
  correct: number;
}

export interface DeckSource {
  decks(): DeckStat[];
  weakItems(limit: number): WeakItem[];
}

export interface ReviewForecastPoint {
  /** tanggal lokal "YYYY-MM-DD" */
  date: string;
  count: number;
}

export interface ReviewSource {
  dueNow(now: Date): number;
  dueByDay(from: Date, days: number): ReviewForecastPoint[];
  oldestOverdueDays(now: Date): number | undefined;
  /** undefined => widget tampil "-" (state SRS belum disimpan) */
  retentionRate?(): number | undefined;
}

export interface GrammarPatternStat {
  id: string;
  title: string;
  seen: number;
  correct: number;
}

export interface MistakeKindCount {
  kind: string;
  count: number;
}

export interface GrammarSource {
  patterns(): GrammarPatternStat[];
  mistakesByKind(): MistakeKindCount[];
}

export interface ListeningSource {
  /** total = trek yang tersedia, heard = sudah didengar sampai habis minimal sekali */
  summary(): { total: number; heard: number };
}

/** `profile` dan `activity` wajib; sisanya opsional — ketiadaannya membuat tab terkait `unavailable`. */
export interface DashboardSources {
  profile: ProfileSource;
  activity: ActivitySource;
  sessions?: SessionSource;
  decks?: DeckSource;
  review?: ReviewSource;
  grammar?: GrammarSource;
  listening?: ListeningSource;
}

/** Jam yang bisa disuntik, untuk tes dan `--now` (konvensi sama dengan @japanize/onboarding). */
export type Clock = () => Date;
