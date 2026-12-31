import type { Stat } from '../model';

export interface ProfileView {
  name: string;
  handle?: string;
  subtitle: string;
}

export interface DailyActivityView {
  granularity: 'daily';
  rows: string[];
  cols: string[];
  levels: number[][];
}

export interface BucketedActivityView {
  granularity: 'weekly' | 'monthly';
  labels: string[];
  values: number[];
}

export type ActivityView = DailyActivityView | BucketedActivityView;

export interface TopDeckRow {
  rank: number;
  label: string;
  cards: number;
}

export interface OverviewView {
  kind: 'overview';
  profile: ProfileView;
  headline: Stat[];
  activity: ActivityView;
  /** jawaban per minggu, 12 minggu terakhir (sparkline layout ringkas, §5.2) */
  trend: number[];
  insights: Stat[];
  topDecks: TopDeckRow[];
  asOf: string;
  /** Belum ada jawaban sama sekali (§5.3): angka "-"/0, tanpa pembagian dengan nol. */
  empty: boolean;
}

export interface DeckProgressRow {
  id: string;
  label: string;
  cards: number;
  started: number;
  mastered: number;
  /** 0..100 */
  accuracy: number;
  /** 0 = belum ada jawaban, akurasi ditampilkan \"-\" */
  answers: number;
}

export interface WeakWordRow {
  label: string;
  hint?: string;
  seen: number;
  /** 0..100 */
  accuracy: number;
}

export interface VocabularyView {
  kind: 'vocabulary';
  /** `due` kosong bila tidak ada ReviewSource */
  totals: { cards: number; started: number; mastered: number; due?: number };
  decks: DeckProgressRow[];
  weakest: WeakWordRow[];
  asOf: string;
  empty: boolean;
}

export interface PatternAccuracyRow {
  id: string;
  title: string;
  seen: number;
  /** 0..100 */
  accuracy: number;
}

export interface MistakeTypeRow {
  kind: string;
  count: number;
}

export interface GrammarView {
  kind: 'grammar';
  practiced: number;
  totalPatterns: number;
  /** 0..100 */
  accuracy: number;
  mistakesLogged: number;
  patterns: PatternAccuracyRow[];
  mistakeTypes: MistakeTypeRow[];
  asOf: string;
  empty: boolean;
}

export interface ReviewForecastRow {
  date: string;
  count: number;
  isToday: boolean;
}

export interface ReviewView {
  kind: 'review';
  dueNow: number;
  dueWithinWindow: number;
  oldestOverdueDays?: number;
  forecast: ReviewForecastRow[];
  retention: Stat;
  asOf: string;
}

export interface HistoryRow {
  id: string;
  date: string;
  deckLabel: string;
  mode: string;
  correct: number;
  total: number;
  /** 0..100 */
  accuracy: number;
  /** sudah diformat, mis. "6m" */
  time: string;
}

export interface HistoryView {
  kind: 'history';
  rows: HistoryRow[];
  page: number;
  pageSize: number;
  totalPages: number;
  total: number;
  asOf: string;
}

export interface SessionAnswerRow {
  label: string;
  hint?: string;
  verdict: string;
  seconds: number;
}

/** Detail satu sesi, dibuka dengan Enter dari History. */
export interface SessionDetailView {
  kind: 'session';
  session: HistoryRow;
  answers: SessionAnswerRow[];
  asOf: string;
}

export interface UnavailableView {
  kind: 'unavailable';
  report: string;
  title: string;
  reason: string;
  asOf: string;
}

/** Discriminated union by `kind` — renderer hanya memetakan ke Ink/React DOM, tanpa hitungan. */
export type ReportView =
  | OverviewView
  | VocabularyView
  | GrammarView
  | ReviewView
  | HistoryView
  | SessionDetailView
  | UnavailableView;
