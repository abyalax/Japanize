/**
 * Statistik per kata. Dipakai penuh mulai Phase 2 (pencatatan jawaban quiz)
 * dan Phase 4 (penjadwalan SRS, kolom due_at). Skema sudah siap di schema/index.ts.
 */
import type { WordStat } from "@japanize/shared";
import type { DB } from "../client.js";

interface Row {
  card_key: string;
  seen: number;
  correct: number;
  last_seen_at: string | null;
  due_at: string | null;
}

function rowToStat(row: Row): WordStat {
  return {
    cardKey: row.card_key,
    seen: row.seen,
    correct: row.correct,
    lastSeenAt: row.last_seen_at,
    dueAt: row.due_at,
  };
}

export function getWordStat(db: DB, cardKey: string): WordStat | undefined {
  const row = db.prepare("SELECT * FROM word_stats WHERE card_key = ?").get(cardKey) as Row | undefined;
  return row ? rowToStat(row) : undefined;
}

export function upsertWordStat(db: DB, stat: WordStat): void {
  db.prepare(
    `INSERT INTO word_stats (card_key, seen, correct, last_seen_at, due_at)
     VALUES (@cardKey, @seen, @correct, @lastSeenAt, @dueAt)
     ON CONFLICT(card_key) DO UPDATE SET
       seen = excluded.seen, correct = excluded.correct,
       last_seen_at = excluded.last_seen_at, due_at = excluded.due_at`,
  ).run(stat);
}

/** TODO(Phase 2): isi saat engine quiz mencatat tiap jawaban (lihat quiz.py QuizRun._finish). */
export function recordQuizSession(_db: DB): void {
  throw new Error("statsRepository.recordQuizSession belum diimplementasi — lihat TODO Phase 2.");
}
