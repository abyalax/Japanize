/**
 * Isi file export progres. Dipakai packages/database (CLI, ditulis ke folder) dan apps/web (ZIP),
 * supaya hasil keduanya bisa dibaca importer yang sama.
 */
import { toCsv } from '../csv/index.js';
import type { GrammarMistake, PatternStat } from '../types/grammar.js';
import type { Settings, WordStat } from '../types/index.js';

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
  settings: Settings;
  unitProgress: readonly ExportedUnit[];
  onboardingFlags: Record<string, string>;
}

const FILES = {
  wordStats: 'word-stats.csv',
  grammarStats: 'grammar-stats.csv',
  quizSessions: 'quiz-sessions.json',
  grammarMistakes: 'grammar-mistakes.json',
  settings: 'settings.json',
  unitProgress: 'unit-progress.csv',
  onboardingFlags: 'onboarding-flags.json',
} as const;

export interface ExportManifest {
  exportedAt: string;
  files: Record<keyof typeof FILES, string>;
  counts: {
    wordStats: number;
    grammarStats: number;
    quizSessions: number;
    grammarMistakes: number;
    unitProgress: number;
  };
}

const json = (data: unknown) => `${JSON.stringify(data, null, 2)}\n`;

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
      grammarMistakes: data.grammarMistakes.length,
      unitProgress: data.unitProgress.length,
    },
  };

  const files: Record<string, string> = {
    [FILES.wordStats]: toCsv(
      ['card_key', 'seen', 'correct', 'last_seen_at', 'due_at', 'ease', 'interval_days', 'reps'],
      data.wordStats.map((s) => ({
        card_key: s.cardKey,
        seen: s.seen,
        correct: s.correct,
        last_seen_at: s.lastSeenAt,
        due_at: s.dueAt,
        ease: s.ease,
        interval_days: s.intervalDays,
        reps: s.reps,
      })),
    ),
    [FILES.grammarStats]: toCsv(
      ['pattern_id', 'seen', 'correct', 'last_seen_at'],
      data.grammarStats.map((s) => ({ pattern_id: s.patternId, seen: s.seen, correct: s.correct, last_seen_at: s.lastSeenAt })),
    ),
    [FILES.quizSessions]: json(data.quizSessions),
    [FILES.grammarMistakes]: json(data.grammarMistakes),
    [FILES.settings]: json(data.settings),
    [FILES.unitProgress]: toCsv(
      ['track', 'number', 'status', 'attempts', 'best_accuracy', 'last_at'],
      data.unitProgress.map((p) => ({
        track: p.ref.track,
        number: p.ref.number,
        status: p.status,
        attempts: p.attempts,
        best_accuracy: p.bestAccuracy,
        last_at: p.lastAt ?? null,
      })),
    ),
    // Flag onboarding (level awal, strategi, sudah lihat pengantar, gagal berturut-turut) bukan bagian dari Settings.
    [FILES.onboardingFlags]: json(data.onboardingFlags),
    'manifest.json': json(manifest),
  };

  return { manifest, files };
}
