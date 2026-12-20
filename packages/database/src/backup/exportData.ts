/**
 * Export progress & stats data to CSV/JSON files (P4.1.1).
 * Convention (matches data/README.md): flat per-row data -> CSV, nested/structured data -> JSON.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { toCsv } from '@japanize/shared';
import type { DB } from '../client.js';
import { getGrammarMistakes, getPatternStats } from '../repositories/grammarRepository.js';
import { loadSettings } from '../repositories/settingsRepository.js';
import { getAllSessionsWithAnswers, getAllWordStats } from '../repositories/statsRepository.js';
import { getAllOnboardingFlags, getAllUnitProgress } from '../repositories/unitProgressRepository.js';

export interface ExportManifest {
  exportedAt: string;
  files: {
    wordStats: string;
    grammarStats: string;
    quizSessions: string;
    grammarMistakes: string;
    settings: string;
    unitProgress: string;
    onboardingFlags: string;
  };
  counts: {
    wordStats: number;
    grammarStats: number;
    quizSessions: number;
    grammarMistakes: number;
    unitProgress: number;
  };
}

function writeJson(path: string, data: unknown): void {
  writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);
}

/** Write every stored progress table into `targetDir`. Returns the manifest written alongside them. */
export function exportProgress(db: DB, targetDir: string): ExportManifest {
  mkdirSync(targetDir, { recursive: true });

  const wordStats = getAllWordStats(db);
  writeFileSync(
    join(targetDir, 'word-stats.csv'),
    toCsv(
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
    ),
  );

  const grammarStats = getPatternStats(db);
  writeFileSync(
    join(targetDir, 'grammar-stats.csv'),
    toCsv(
      ['pattern_id', 'seen', 'correct', 'last_seen_at'],
      grammarStats.map((s) => ({ pattern_id: s.patternId, seen: s.seen, correct: s.correct, last_seen_at: s.lastSeenAt })),
    ),
  );

  const sessions = getAllSessionsWithAnswers(db);
  writeJson(join(targetDir, 'quiz-sessions.json'), sessions);

  const mistakes = getGrammarMistakes(db, { limit: Number.MAX_SAFE_INTEGER });
  writeJson(join(targetDir, 'grammar-mistakes.json'), mistakes);

  const settings = loadSettings(db);
  writeJson(join(targetDir, 'settings.json'), settings);

  const unitProgress = getAllUnitProgress(db);
  writeFileSync(
    join(targetDir, 'unit-progress.csv'),
    toCsv(
      ['track', 'number', 'status', 'attempts', 'best_accuracy', 'last_at'],
      unitProgress.map((p) => ({
        track: p.ref.track,
        number: p.ref.number,
        status: p.status,
        attempts: p.attempts,
        best_accuracy: p.bestAccuracy,
        last_at: p.lastAt ?? null,
      })),
    ),
  );
  // Flag onboarding (level awal, strategi, sudah lihat pengantar, gagal berturut-turut) bukan bagian dari Settings.
  writeJson(join(targetDir, 'onboarding-flags.json'), getAllOnboardingFlags(db));

  const manifest: ExportManifest = {
    exportedAt: new Date().toISOString(),
    files: {
      wordStats: 'word-stats.csv',
      grammarStats: 'grammar-stats.csv',
      quizSessions: 'quiz-sessions.json',
      grammarMistakes: 'grammar-mistakes.json',
      settings: 'settings.json',
      unitProgress: 'unit-progress.csv',
      onboardingFlags: 'onboarding-flags.json',
    },
    counts: {
      wordStats: wordStats.length,
      grammarStats: grammarStats.length,
      quizSessions: sessions.length,
      grammarMistakes: mistakes.length,
      unitProgress: unitProgress.length,
    },
  };
  writeJson(join(targetDir, 'manifest.json'), manifest);
  return manifest;
}
