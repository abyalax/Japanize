/**
 * Statistik per kata + riwayat sesi quiz (P1.5 Progress tracking).
 * Tabel: word_stats (seen/correct per kata; kolom due_at dipakai SRS di P3), quiz_sessions, quiz_answers.
 */
import type {
  AnswerRecord,
  Direction,
  Mode,
  QuizAnswer,
  QuizSessionRecord,
  QuizSessionSummary,
  StoredQuizSession,
  Verdict,
  WordStat,
} from '@japanize/shared';
import type { DB } from '../client.js';

export type { AnswerRecord, QuizSessionRecord, StoredQuizSession };

/** Riwayat sesi yang disimpan (sesi lebih lama dibuang, sama seperti MAX_SESSIONS di versi Python). */
export const MAX_SESSIONS = 200;

interface Row {
  card_key: string;
  seen: number;
  correct: number;
  last_seen_at: string | null;
  due_at: string | null;
  ease: number;
  interval_days: number;
  reps: number;
}

function rowToStat(row: Row): WordStat {
  return {
    cardKey: row.card_key,
    seen: row.seen,
    correct: row.correct,
    lastSeenAt: row.last_seen_at,
    dueAt: row.due_at,
    ease: row.ease,
    intervalDays: row.interval_days,
    reps: row.reps,
  };
}

export function getWordStat(db: DB, cardKey: string): WordStat | undefined {
  const row = db.prepare('SELECT * FROM word_stats WHERE card_key = ?').get(cardKey) as Row | undefined;
  return row ? rowToStat(row) : undefined;
}

export function getAllWordStats(db: DB): WordStat[] {
  return (db.prepare('SELECT * FROM word_stats').all() as Row[]).map(rowToStat);
}

const UPSERT_STAT = `INSERT INTO word_stats (card_key, seen, correct, last_seen_at, due_at, ease, interval_days, reps)
  VALUES (@cardKey, @seen, @correct, @lastSeenAt, @dueAt, @ease, @intervalDays, @reps)
  ON CONFLICT(card_key) DO UPDATE SET
    seen = excluded.seen, correct = excluded.correct,
    last_seen_at = excluded.last_seen_at, due_at = excluded.due_at,
    ease = excluded.ease, interval_days = excluded.interval_days, reps = excluded.reps`;

export function upsertWordStat(db: DB, stat: WordStat): void {
  db.prepare(UPSERT_STAT).run(stat);
}

/** Jawaban sejak waktu `sinceIso` (inklusif), untuk ringkasan mingguan (P3.4.2). */
export function getAnswersSince(db: DB, sinceIso: string): AnswerRecord[] {
  const rows = db
    .prepare(
      `SELECT card_key, verdict, points, answered_at FROM quiz_answers
       WHERE answered_at >= ? ORDER BY answered_at`,
    )
    .all(sinceIso) as { card_key: string; verdict: Verdict; points: number; answered_at: string }[];
  return rows.map((r) => ({ cardKey: r.card_key, verdict: r.verdict, points: r.points, answeredAt: r.answered_at }));
}

/**
 * Simpan satu sesi quiz selesai: baris sesi + jawaban per kata + statistik kata, dalam satu transaksi.
 * Mengembalikan id sesi.
 */
export function recordQuizSession(db: DB, record: QuizSessionRecord): number {
  const tx = db.transaction((): number => {
    const info = db
      .prepare(
        `INSERT INTO quiz_sessions (started_at, finished_at, direction, mode, lessons, summary)
         VALUES (@startedAt, @finishedAt, @direction, @mode, @lessons, @summary)`,
      )
      .run({
        startedAt: record.startedAt,
        finishedAt: record.finishedAt,
        direction: record.direction,
        mode: record.mode,
        lessons: record.lessons,
        summary: JSON.stringify(record.summary),
      });
    const sessionId = Number(info.lastInsertRowid);

    const insertAnswer = db.prepare(
      `INSERT INTO quiz_answers (session_id, card_key, verdict, given_text, seconds, hints_used, points, answered_at)
       VALUES (@sessionId, @cardKey, @verdict, @givenText, @seconds, @hintsUsed, @points, @answeredAt)`,
    );
    for (const answer of record.answers) insertAnswer.run({ sessionId, ...answer });

    const upsert = db.prepare(UPSERT_STAT);
    for (const stat of record.wordStats) upsert.run(stat);

    // Buang sesi terlama bila melebihi batas (jawabannya ikut terhapus lewat ON DELETE CASCADE).
    db.prepare(
      `DELETE FROM quiz_sessions
       WHERE id <= (SELECT id FROM quiz_sessions ORDER BY id DESC LIMIT 1 OFFSET ?)`,
    ).run(MAX_SESSIONS);

    return sessionId;
  });
  return tx();
}

function parseSummary(raw: string | null): QuizSessionSummary | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as QuizSessionSummary;
  } catch {
    return null;
  }
}

interface SessionRow {
  id: number;
  started_at: string;
  finished_at: string | null;
  direction: Direction;
  mode: Mode;
  lessons: string;
  summary: string | null;
}

function toStoredSession(r: SessionRow): StoredQuizSession {
  return {
    id: r.id,
    startedAt: r.started_at,
    finishedAt: r.finished_at,
    direction: r.direction,
    mode: r.mode,
    lessons: r.lessons,
    summary: parseSummary(r.summary),
  };
}

/** Sesi terbaru lebih dulu. */
export function getRecentSessions(db: DB, limit = 10): StoredQuizSession[] {
  const rows = db.prepare('SELECT * FROM quiz_sessions ORDER BY id DESC LIMIT ?').all(limit) as SessionRow[];
  return rows.map(toStoredSession);
}

export function countSessions(db: DB): number {
  return (db.prepare('SELECT COUNT(*) AS n FROM quiz_sessions').get() as { n: number }).n;
}

export interface SessionWithAnswers extends StoredQuizSession {
  answers: QuizAnswer[];
}

/** Every session with its answers nested in, oldest first. Used for the full progress export (P4.1.1). */
export function getAllSessionsWithAnswers(db: DB): SessionWithAnswers[] {
  const sessions = db.prepare('SELECT * FROM quiz_sessions ORDER BY id').all() as SessionRow[];
  const answerRows = db.prepare('SELECT * FROM quiz_answers ORDER BY session_id, id').all() as {
    session_id: number;
    card_key: string;
    verdict: Verdict;
    given_text: string;
    seconds: number;
    hints_used: number;
    points: number;
    answered_at: string;
  }[];

  const bySession = new Map<number, QuizAnswer[]>();
  for (const row of answerRows) {
    const list = bySession.get(row.session_id) ?? [];
    list.push({
      cardKey: row.card_key,
      verdict: row.verdict,
      givenText: row.given_text,
      seconds: row.seconds,
      hintsUsed: row.hints_used,
      points: row.points,
      answeredAt: row.answered_at,
    });
    bySession.set(row.session_id, list);
  }

  return sessions.map((r) => ({ ...toStoredSession(r), answers: bySession.get(r.id) ?? [] }));
}

/** True if a session with the same identifying fields is already stored (dedup for re-imports, P4.1). */
export function sessionExists(
  db: DB,
  s: { startedAt: string; finishedAt: string; direction: Direction; mode: Mode; lessons: string },
): boolean {
  return (
    db
      .prepare(
        'SELECT 1 FROM quiz_sessions WHERE started_at = ? AND finished_at = ? AND direction = ? AND mode = ? AND lessons = ?',
      )
      .get(s.startedAt, s.finishedAt, s.direction, s.mode, s.lessons) !== undefined
  );
}

/** Hapus semua statistik (word_stats, quiz_sessions, quiz_answers). */
export function deleteAllStats(db: DB): void {
  const tx = db.transaction(() => {
    db.prepare('DELETE FROM quiz_answers').run();
    db.prepare('DELETE FROM quiz_sessions').run();
    db.prepare('DELETE FROM word_stats').run();
  });
  tx();
}
