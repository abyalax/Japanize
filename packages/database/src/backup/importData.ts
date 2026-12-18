/**
 * Import progress data from a folder written by exportProgress (P4.1.1), or restore from it.
 * Upserts/dedupes rather than wiping — safe to run against a database that already has data.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type {
  Direction,
  GrammarMistake,
  Mode,
  PatternStat,
  QuizAnswer,
  QuizSessionSummary,
  Settings,
  WordStat,
} from '@japanize/shared';
import { fromCsv } from '@japanize/shared';
import type { DB } from '../client.js';
import { importGrammarMistakes, setPatternStat } from '../repositories/grammarRepository.js';
import { saveSettings } from '../repositories/settingsRepository.js';
import { recordQuizSession, sessionExists, upsertWordStat } from '../repositories/statsRepository.js';

export class ImportError extends Error {}

export interface ImportSummary {
  wordStats: number;
  grammarStats: number;
  quizSessions: number;
  grammarMistakes: number;
  settings: boolean;
}

interface ExportedSession {
  startedAt: string;
  finishedAt: string | null;
  direction: Direction;
  mode: Mode;
  lessons: string;
  summary: QuizSessionSummary | null;
  answers: QuizAnswer[];
}

function readJson<T>(path: string): T | undefined {
  if (!existsSync(path)) return undefined;
  return JSON.parse(readFileSync(path, 'utf-8')) as T;
}

function importWordStats(db: DB, path: string): number {
  if (!existsSync(path)) return 0;
  let n = 0;
  for (const row of fromCsv(readFileSync(path, 'utf-8'))) {
    // Kolom SRS (ease, interval_days, reps) ada sejak ekspor v3; file lama tanpa kolom itu memakai nilai awal.
    const stat: WordStat = {
      cardKey: row.card_key,
      seen: Number(row.seen) || 0,
      correct: Number(row.correct) || 0,
      lastSeenAt: row.last_seen_at || null,
      dueAt: row.due_at || null,
      ease: Number(row.ease) || 2.5,
      intervalDays: Number(row.interval_days) || 0,
      reps: Number(row.reps) || 0,
    };
    upsertWordStat(db, stat);
    n++;
  }
  return n;
}

function importGrammarStats(db: DB, path: string): number {
  if (!existsSync(path)) return 0;
  let n = 0;
  for (const row of fromCsv(readFileSync(path, 'utf-8'))) {
    const stat: PatternStat = {
      patternId: row.pattern_id,
      seen: Number(row.seen) || 0,
      correct: Number(row.correct) || 0,
      lastSeenAt: row.last_seen_at || null,
    };
    setPatternStat(db, stat);
    n++;
  }
  return n;
}

function importQuizSessions(db: DB, path: string): number {
  const sessions = readJson<ExportedSession[]>(path) ?? [];
  let n = 0;
  for (const s of sessions) {
    if (!s.finishedAt || !s.summary) continue; // unfinished sessions aren't recorded elsewhere either
    if (
      sessionExists(db, {
        startedAt: s.startedAt,
        finishedAt: s.finishedAt,
        direction: s.direction,
        mode: s.mode,
        lessons: s.lessons,
      })
    ) {
      continue;
    }
    recordQuizSession(db, {
      startedAt: s.startedAt,
      finishedAt: s.finishedAt,
      direction: s.direction,
      mode: s.mode,
      lessons: s.lessons,
      summary: s.summary,
      answers: s.answers,
      wordStats: [],
    });
    n++;
  }
  return n;
}

/** Read a folder written by exportProgress and merge it into `db`. Returns how many rows landed. */
export function importProgress(db: DB, sourceDir: string): ImportSummary {
  if (!existsSync(sourceDir)) throw new ImportError(`Folder tidak ditemukan: ${sourceDir}`);

  const wordStats = importWordStats(db, join(sourceDir, 'word-stats.csv'));
  const grammarStats = importGrammarStats(db, join(sourceDir, 'grammar-stats.csv'));
  const mistakes = importGrammarMistakes(db, readJson<GrammarMistake[]>(join(sourceDir, 'grammar-mistakes.json')) ?? []);
  const quizSessions = importQuizSessions(db, join(sourceDir, 'quiz-sessions.json'));
  const settings = readJson<Settings>(join(sourceDir, 'settings.json'));
  if (settings) saveSettings(db, settings);

  return { wordStats, grammarStats, quizSessions, grammarMistakes: mistakes, settings: Boolean(settings) };
}
