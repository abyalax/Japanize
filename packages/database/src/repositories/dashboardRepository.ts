/** Query baca untuk dashboard (P7.5), plus log percobaan grammar untuk export/import. */
import type { Verdict } from '@japanize/shared';
import type { DB } from '../client.js';

export interface AnswerLogRow {
  answeredAt: string;
  verdict: Verdict;
  seconds: number;
  hintsUsed: number;
}

export function getAnswerLog(db: DB, sinceIso: string): AnswerLogRow[] {
  return db
    .prepare(
      `SELECT answered_at AS answeredAt, verdict, seconds, hints_used AS hintsUsed
       FROM quiz_answers WHERE answered_at >= ?`,
    )
    .all(sinceIso) as AnswerLogRow[];
}

export interface GrammarAttemptRow {
  patternId: string;
  exampleId: string;
  exercise: string;
  verdict: string;
  at: string;
}

const ATTEMPT_COLUMNS = 'pattern_id AS patternId, example_id AS exampleId, exercise, verdict, at';

export function getGrammarAttemptsSince(db: DB, sinceIso: string): GrammarAttemptRow[] {
  return db.prepare(`SELECT ${ATTEMPT_COLUMNS} FROM grammar_attempts WHERE at >= ?`).all(sinceIso) as GrammarAttemptRow[];
}

export function getAllGrammarAttempts(db: DB): GrammarAttemptRow[] {
  return db.prepare(`SELECT ${ATTEMPT_COLUMNS} FROM grammar_attempts ORDER BY id`).all() as GrammarAttemptRow[];
}

/** Baris yang sama persis (pola, contoh, latihan, waktu) dilewati agar import ulang aman. */
export function importGrammarAttempts(db: DB, rows: readonly GrammarAttemptRow[]): number {
  const exists = db.prepare('SELECT 1 FROM grammar_attempts WHERE pattern_id = ? AND example_id = ? AND exercise = ? AND at = ?');
  const insert = db.prepare(
    'INSERT INTO grammar_attempts (pattern_id, example_id, exercise, verdict, at) VALUES (@patternId, @exampleId, @exercise, @verdict, @at)',
  );
  let inserted = 0;
  db.transaction(() => {
    for (const row of rows) {
      if (exists.get(row.patternId, row.exampleId, row.exercise, row.at)) continue;
      insert.run(row);
      inserted++;
    }
  })();
  return inserted;
}

export interface SessionPageRow {
  id: number;
  startedAt: string;
  mode: string;
  lessons: string;
  summary: string | null;
}

/** Sesi terbaru (berdasarkan waktu mulai, bukan urutan insert, supaya sesi hasil import tetap urut). */
export function getSessionPage(db: DB, limit: number, offset: number): SessionPageRow[] {
  return db
    .prepare(
      `SELECT id, started_at AS startedAt, mode, lessons, summary FROM quiz_sessions
       ORDER BY started_at DESC, id DESC LIMIT ? OFFSET ?`,
    )
    .all(limit, offset) as SessionPageRow[];
}

export interface SessionAnswerRow {
  cardKey: string;
  verdict: Verdict;
  seconds: number;
}

export function getSessionAnswers(db: DB, sessionId: number): SessionAnswerRow[] {
  return db
    .prepare('SELECT card_key AS cardKey, verdict, seconds FROM quiz_answers WHERE session_id = ? ORDER BY id')
    .all(sessionId) as SessionAnswerRow[];
}
