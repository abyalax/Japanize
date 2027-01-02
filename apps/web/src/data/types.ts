/**
 * Kontrak data layer web. Nama dan perilaku mengikuti repository di `packages/database`,
 * bedanya semua method async karena IndexedDB.
 */

import type { ListeningProgress } from '@japanize/listening';
import type { KosakataEntry, PolaEntry } from '@japanize/sentences';
import type {
  AnswerRecord,
  Card,
  CardSource,
  Deck,
  GrammarExerciseKind,
  GrammarMistake,
  GrammarMistakeKind,
  GrammarPattern,
  PatternStat,
  QuizAnswer,
  QuizSessionRecord,
  Settings,
  StoredQuizSession,
  Verdict,
  WordStat,
} from '@japanize/shared';

export interface CardRecord {
  key: string;
  card: Card;
  source: CardSource;
}

export interface LessonSummary {
  number: number;
  cardCount: number;
  /** jumlah kata yang ditambah pengguna */
  userCount: number;
}

/** Nomor urut diisi repository. */
export type NewCard = Omit<Card, 'index'>;

/** Kesalahan yang boleh ditampilkan ke pengguna. UI memetakan `code` ke katalog (WEB_STRINGS), bukan teks English. */
export type CardErrorCode = 'not-found' | 'lesson-file' | 'duplicate';
export class CardError extends Error {
  constructor(
    readonly code: CardErrorCode,
    readonly params: Record<string, string | number> = {},
  ) {
    super(code);
    this.name = 'CardError';
  }
}

export interface VocabularyRepository {
  /** mengganti kata dari file; kata buatan pengguna dipertahankan */
  importDeck(deck: Deck): Promise<void>;
  /** true setelah import; seed tidak lagi menimpa kata dari file */
  hasCustomDeck(): Promise<boolean>;
  restoreBuiltInDeck(): Promise<void>;
  getLessonSummaries(): Promise<LessonSummary[]>;
  getCardRecords(lessons?: readonly number[]): Promise<CardRecord[]>;
  getCards(lessons?: readonly number[]): Promise<Card[]>;
  addCard(card: NewCard): Promise<Card>;
  updateCard(lesson: number, index: number, next: NewCard): Promise<Card>;
  deleteCard(lesson: number, index: number): Promise<Card>;
}

export interface SettingsRepository {
  load(): Promise<Settings>;
  save(settings: Settings): Promise<void>;
}

export interface SessionWithAnswers extends StoredQuizSession {
  answers: QuizAnswer[];
}

export interface StatsRepository {
  getWordStat(cardKey: string): Promise<WordStat | undefined>;
  getAllWordStats(): Promise<WordStat[]>;
  upsertWordStat(stat: WordStat): Promise<void>;
  /** mengembalikan id sesi */
  recordQuizSession(record: QuizSessionRecord): Promise<number>;
  /** terbaru lebih dulu */
  getRecentSessions(limit?: number): Promise<StoredQuizSession[]>;
  countSessions(): Promise<number>;
  getAnswersSince(sinceIso: string): Promise<AnswerRecord[]>;
  /** terlama lebih dulu, untuk export */
  getAllSessionsWithAnswers(): Promise<SessionWithAnswers[]>;
  sessionExists(
    session: Pick<QuizSessionRecord, 'startedAt' | 'finishedAt' | 'direction' | 'mode' | 'lessons'>,
  ): Promise<boolean>;
  deleteAll(): Promise<void>;
}

export interface GrammarAttemptInput {
  patternId: string;
  exampleId: string;
  exercise: GrammarExerciseKind;
  verdict: Verdict;
  mistakeKind?: GrammarMistakeKind;
  givenText: string;
  expectedText: string;
  at?: Date;
}

export interface GrammarRepository {
  /** false bila isi seed tidak berubah */
  seed(patterns: readonly GrammarPattern[]): Promise<boolean>;
  getPatterns(): Promise<GrammarPattern[]>;
  getPattern(id: string): Promise<GrammarPattern | undefined>;
  recordAttempt(attempt: GrammarAttemptInput): Promise<void>;
  getPatternStats(): Promise<PatternStat[]>;
  getAttemptsSince(sinceIso: string): Promise<{ at: string; verdict: string }[]>;
  setPatternStat(stat: PatternStat): Promise<void>;
  /** terbaru lebih dulu */
  getMistakes(options?: { patternId?: string; limit?: number }): Promise<GrammarMistake[]>;
  /** mengembalikan jumlah baris baru */
  importMistakes(mistakes: readonly GrammarMistake[]): Promise<number>;
}

/** Sama dengan `UnitStatus` di @japanize/onboarding. */
export type UnitStatus = 'passed' | 'in-progress' | 'available' | 'unavailable' | 'skipped';

export interface UnitProgress {
  ref: { track: string; number: number };
  status: UnitStatus;
  attempts: number;
  /** 0..1 */
  bestAccuracy: number;
  lastAt?: string;
}

export interface UnitProgressRepository {
  get(ref: UnitProgress['ref']): Promise<UnitProgress | undefined>;
  save(progress: UnitProgress): Promise<void>;
  all(): Promise<UnitProgress[]>;
  flag(key: string): Promise<string | undefined>;
  /** semua flag, untuk export */
  flags(): Promise<Record<string, string>>;
  setFlag(key: string, value: string): Promise<void>;
  reset(): Promise<void>;
}

/** Tidak ada padanannya di SQLite: CLI membaca lesson.json langsung dari file. */
export interface SentenceRepository {
  getPatterns(): Promise<PolaEntry[]>;
  /** kosakata berkategori dari data bawaan; kata tambahan pengguna tidak punya kategori */
  getVocabulary(): Promise<KosakataEntry[]>;
}

export interface KanjiEntry {
  char: string;
  level: 'N5' | 'N4' | 'N3';
  /** arti dalam bahasa Inggris */
  meanings: string[];
  on: string[];
  kun: string[];
}

export interface KanjiRepository {
  all(): Promise<KanjiEntry[]>;
}

export interface ListeningIndexEntry {
  id: string;
  lesson?: number;
}

export interface ListeningRepository {
  progress(): Promise<ListeningProgress>;
  record(trackId: string, now?: Date): Promise<void>;
  /** trek yang terakhir dipilih pengguna, untuk Learn dan Dashboard */
  index(): Promise<ListeningIndexEntry[]>;
  saveIndex(tracks: readonly ListeningIndexEntry[]): Promise<void>;
}

export interface Repositories {
  listening: ListeningRepository;
  vocabulary: VocabularyRepository;
  settings: SettingsRepository;
  stats: StatsRepository;
  grammar: GrammarRepository;
  unitProgress: UnitProgressRepository;
  sentences: SentenceRepository;
  kanji: KanjiRepository;
}
