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
import { DIRECTIONS, fromCsv } from '@japanize/shared';
import type { DB } from '../client.js';
import { importGrammarAttempts } from '../repositories/dashboardRepository.js';
import { importGrammarMistakes, setPatternStat } from '../repositories/grammarRepository.js';
import { mergeListeningProgress } from '../repositories/listeningRepository.js';
import { saveSettings } from '../repositories/settingsRepository.js';
import { recordQuizSession, sessionExists, upsertWordStat } from '../repositories/statsRepository.js';
import {
  getUnitProgress,
  type StoredUnitStatus,
  saveUnitProgress,
  setOnboardingFlag,
} from '../repositories/unitProgressRepository.js';

export class ImportError extends Error {}

export interface ImportSummary {
  wordStats: number;
  grammarStats: number;
  quizSessions: number;
  grammarMistakes: number;
  grammarAttempts: number;
  settings: boolean;
  unitProgress: number;
  listening: number;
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

const UNIT_STATUSES: readonly StoredUnitStatus[] = ['passed', 'in-progress', 'available', 'unavailable', 'skipped'];

/**
 * Upsert progres unit onboarding. Bila unit sudah ada di database, hasil terbaik menang: unit yang sudah
 * lulus tidak pernah diturunkan, percobaan dan akurasi terbaik diambil yang lebih besar.
 */
function importUnitProgress(db: DB, path: string): number {
  if (!existsSync(path)) return 0;
  let n = 0;
  for (const row of fromCsv(readFileSync(path, 'utf-8'))) {
    const number = Number(row.number);
    const status = row.status as StoredUnitStatus;
    if (!row.track || !Number.isInteger(number) || number < 1 || !UNIT_STATUSES.includes(status)) continue;
    const ref = { track: row.track, number };
    const incoming = {
      ref,
      status,
      attempts: Number(row.attempts) || 0,
      bestAccuracy: Number(row.best_accuracy) || 0,
      ...(row.last_at ? { lastAt: row.last_at } : {}),
    };
    const existing = getUnitProgress(db, ref);
    if (existing) {
      const passed = existing.status === 'passed' || incoming.status === 'passed';
      saveUnitProgress(db, {
        ref,
        status: passed ? 'passed' : incoming.status,
        attempts: Math.max(existing.attempts, incoming.attempts),
        bestAccuracy: Math.max(existing.bestAccuracy, incoming.bestAccuracy),
        lastAt: [existing.lastAt, incoming.lastAt]
          .filter((value): value is string => Boolean(value))
          .sort((a, b) => a.localeCompare(b))
          .pop(),
      });
    } else {
      saveUnitProgress(db, incoming);
    }
    n++;
  }
  return n;
}

/** Flag onboarding hanya diisi bila belum ada di database (pilihan pengguna saat ini tidak ditimpa). */
function importOnboardingFlags(db: DB, flags: Record<string, string> | undefined): void {
  if (!flags) return;
  for (const [key, value] of Object.entries(flags)) {
    if (typeof value !== 'string') continue;
    const exists = db.prepare('SELECT 1 FROM settings WHERE key = ?').get(`onboarding.${key}`);
    if (!exists) setOnboardingFlag(db, key, value);
  }
}

function importListening(db: DB, path: string): number {
  if (!existsSync(path)) return 0;
  let n = 0;
  for (const row of fromCsv(readFileSync(path, 'utf-8'))) {
    const plays = Number(row.plays);
    if (!row.track_id || !row.last_played_at || !Number.isInteger(plays) || plays < 1) continue;
    mergeListeningProgress(db, row.track_id, plays, row.last_played_at);
    n++;
  }
  return n;
}

function importAttempts(db: DB, path: string): number {
  if (!existsSync(path)) return 0;
  const rows = fromCsv(readFileSync(path, 'utf-8'))
    .filter((r) => r.pattern_id && r.example_id && r.at)
    .map((r) => ({ patternId: r.pattern_id, exampleId: r.example_id, exercise: r.exercise, verdict: r.verdict, at: r.at }));
  return importGrammarAttempts(db, rows);
}

function importQuizSessions(db: DB, path: string): number {
  const sessions = readJson<ExportedSession[]>(path) ?? [];
  let n = 0;
  for (const s of sessions) {
    if (!s.finishedAt || !s.summary) continue; // unfinished sessions aren't recorded elsewhere either
    if (!DIRECTIONS.includes(s.direction)) {
      throw new Error(`Arah sesi '${s.direction}' di ${path} tidak dikenal (pilih: ${DIRECTIONS.join(', ')}).`);
    }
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
  const grammarAttempts = importAttempts(db, join(sourceDir, 'grammar-attempts.csv'));
  const quizSessions = importQuizSessions(db, join(sourceDir, 'quiz-sessions.json'));
  const settings = readJson<Settings>(join(sourceDir, 'settings.json'));
  if (settings) saveSettings(db, settings);
  const unitProgress = importUnitProgress(db, join(sourceDir, 'unit-progress.csv'));
  importOnboardingFlags(db, readJson<Record<string, string>>(join(sourceDir, 'onboarding-flags.json')));

  return {
    wordStats,
    grammarStats,
    quizSessions,
    grammarMistakes: mistakes,
    grammarAttempts,
    settings: Boolean(settings),
    unitProgress,
    listening: importListening(db, join(sourceDir, 'listening-progress.csv')),
  };
}
