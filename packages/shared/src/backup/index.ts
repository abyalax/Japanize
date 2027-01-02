/**
 * Isi file export progres. Dipakai packages/database (CLI, ditulis ke folder) dan apps/web (ZIP),
 * supaya hasil keduanya bisa dibaca importer yang sama.
 */
import { toCsv } from '../csv/index.js';
import type { GrammarMistake, PatternStat } from '../types/grammar.js';
import type { GrammarAttempt, Settings, WordStat } from '../types/index.js';

export interface ProgressDataSource {
  getWordStats(): readonly WordStat[] | Promise<readonly WordStat[]>;
  getGrammarStats(): readonly PatternStat[] | Promise<readonly PatternStat[]>;
  getQuizSessions(): readonly unknown[] | Promise<readonly unknown[]>;
  getGrammarMistakes(): readonly GrammarMistake[] | Promise<readonly GrammarMistake[]>;
  getGrammarAttempts(): readonly GrammarAttempt[] | Promise<readonly GrammarAttempt[]>;
  getSettings(): Settings | Promise<Settings>;
  getUnitProgress(): readonly ExportedUnit[] | Promise<readonly ExportedUnit[]>;
  getOnboardingFlags(): Record<string, string> | Promise<Record<string, string>>;
  getListeningProgress(): ListeningRows | Promise<ListeningRows>;
  getExtraFiles?(): Record<string, string> | Promise<Record<string, string>>;
}

type ListeningRows = Readonly<Record<string, { plays: number; lastPlayedAt: string }>>;

export interface ExportedUnit {
  ref: { track: string; number: number };
  status: string;
  attempts: number;
  bestAccuracy: number;
  lastAt?: string;
}

export interface ProgressData {
  wordStats: readonly WordStat[];
  grammarStats: readonly PatternStat[];
  quizSessions: readonly unknown[];
  grammarMistakes: readonly GrammarMistake[];
  grammarAttempts: readonly GrammarAttempt[];
  settings: Settings;
  unitProgress: readonly ExportedUnit[];
  onboardingFlags: Record<string, string>;
  listening: ListeningRows;
}

const FILES = {
  wordStats: 'word-stats.csv',
  grammarStats: 'grammar-stats.csv',
  quizSessions: 'quiz-sessions.json',
  grammarMistakes: 'grammar-mistakes.json',
  grammarAttempts: 'grammar-attempts.csv',
  settings: 'settings.json',
  unitProgress: 'unit-progress.csv',
  onboardingFlags: 'onboarding-flags.json',
  listening: 'listening-progress.csv',
} as const;

export interface ExportManifest {
  exportedAt: string;
  files: Record<keyof typeof FILES, string>;
  counts: {
    wordStats: number;
    grammarStats: number;
    quizSessions: number;
    grammarAttempts: number;
    grammarMistakes: number;
    unitProgress: number;
    listening: number;
  };
}

const json = (data: unknown) => `${JSON.stringify(data, null, 2)}\n`;

function mapWordStatsToCsv(wordStats: readonly WordStat[]) {
  return toCsv(
    ['card_key', 'seen', 'correct', 'last_seen_at', 'due_at', 'ease', 'interval_days', 'reps'],
    wordStats.map((s) => ({
      card_key: s.cardKey,
      seen: s.seen,
      correct: s.correct,
      last_seen_at: s.lastSeenAt,
      due_at: s.dueAt,
      ease: s.ease,
      interval_days: s.intervalDays,
      reps: s.reps,
    })),
  );
}

function mapGrammarStatsToCsv(grammarStats: readonly PatternStat[]) {
  return toCsv(
    ['pattern_id', 'seen', 'correct', 'last_seen_at'],
    grammarStats.map((s) => ({ pattern_id: s.patternId, seen: s.seen, correct: s.correct, last_seen_at: s.lastSeenAt })),
  );
}

function mapGrammarAttempsToCsv(grammarAttempts: readonly GrammarAttempt[]) {
  return toCsv(
    ['pattern_id', 'example_id', 'exercise', 'verdict', 'at'],
    grammarAttempts.map((a) => ({
      pattern_id: a.patternId,
      example_id: a.exampleId,
      exercise: a.exercise,
      verdict: a.verdict,
      at: a.at,
    })),
  );
}

function mapUnitProgressToCsv(unitProgress: readonly ExportedUnit[]) {
  return toCsv(
    ['track', 'number', 'status', 'attempts', 'best_accuracy', 'last_at'],
    unitProgress.map((p) => ({
      track: p.ref.track,
      number: p.ref.number,
      status: p.status,
      attempts: p.attempts,
      best_accuracy: p.bestAccuracy,
      last_at: p.lastAt ?? null,
    })),
  );
}

/** Nama file -> isinya, termasuk manifest.json. */
export function progressExport(
  data: ProgressData,
  now = new Date(),
): { manifest: ExportManifest; files: Record<string, string> } {
  const manifest: ExportManifest = {
    exportedAt: now.toISOString(),
    files: { ...FILES },
    counts: {
      wordStats: data.wordStats.length,
      grammarStats: data.grammarStats.length,
      quizSessions: data.quizSessions.length,
      grammarAttempts: data.grammarAttempts.length,
      grammarMistakes: data.grammarMistakes.length,
      unitProgress: data.unitProgress.length,
      listening: Object.keys(data.listening).length,
    },
  };

  const files: Record<string, string> = {
    [FILES.wordStats]: mapWordStatsToCsv(data.wordStats),
    [FILES.grammarStats]: mapGrammarStatsToCsv(data.grammarStats),
    [FILES.quizSessions]: json(data.quizSessions),
    [FILES.grammarMistakes]: json(data.grammarMistakes),
    [FILES.grammarAttempts]: mapGrammarAttempsToCsv(data.grammarAttempts),
    [FILES.settings]: json(data.settings),
    [FILES.unitProgress]: mapUnitProgressToCsv(data.unitProgress),
    // Flag onboarding (level awal, strategi, sudah lihat pengantar, gagal berturut-turut) bukan bagian dari Settings.
    [FILES.onboardingFlags]: json(data.onboardingFlags),
    [FILES.listening]: toCsv(
      ['track_id', 'plays', 'last_played_at'],
      Object.entries(data.listening).map(([id, p]) => ({ track_id: id, plays: p.plays, last_played_at: p.lastPlayedAt })),
    ),
    'manifest.json': json(manifest),
  };

  return { manifest, files };
}

/** Generic export using a data source adapter. Merges extra files if provided. */
export async function exportProgressFromSource(
  source: ProgressDataSource,
  now = new Date(),
): Promise<{ manifest: ExportManifest; files: Record<string, string> }> {
  const [
    wordStats,
    grammarStats,
    quizSessions,
    grammarMistakes,
    grammarAttempts,
    settings,
    unitProgress,
    onboardingFlags,
    listening,
    extraFiles,
  ] = await Promise.all([
    source.getWordStats(),
    source.getGrammarStats(),
    source.getQuizSessions(),
    source.getGrammarMistakes(),
    source.getGrammarAttempts(),
    source.getSettings(),
    source.getUnitProgress(),
    source.getOnboardingFlags(),
    source.getListeningProgress(),
    source.getExtraFiles?.(),
  ]);

  const result = progressExport(
    {
      wordStats,
      grammarStats,
      quizSessions,
      grammarMistakes,
      grammarAttempts,
      settings,
      unitProgress,
      onboardingFlags,
      listening,
    },
    now,
  );

  if (extraFiles) {
    Object.assign(result.files, extraFiles);
  }

  return result;
}
