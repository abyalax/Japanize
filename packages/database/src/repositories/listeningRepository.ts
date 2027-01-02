import type { ListeningProgress } from '@japanize/listening';
import type { DB } from '../client.js';

export function getListeningProgress(db: DB): ListeningProgress {
  const rows = db.prepare('SELECT track_id, plays, last_played_at FROM listening_progress ORDER BY track_id').all() as {
    track_id: string;
    plays: number;
    last_played_at: string;
  }[];
  return Object.fromEntries(rows.map((r) => [r.track_id, { plays: r.plays, lastPlayedAt: r.last_played_at }]));
}

export function recordListeningPlay(db: DB, trackId: string, now: Date = new Date()): void {
  db.prepare(
    `INSERT INTO listening_progress (track_id, plays, last_played_at) VALUES (?, 1, ?)
     ON CONFLICT(track_id) DO UPDATE SET plays = plays + 1, last_played_at = excluded.last_played_at`,
  ).run(trackId, now.toISOString());
}

/** Untuk impor: ambil yang terbesar, sehingga impor berulang tidak menggandakan hitungan. */
export function mergeListeningProgress(db: DB, trackId: string, plays: number, lastPlayedAt: string): void {
  db.prepare(
    `INSERT INTO listening_progress (track_id, plays, last_played_at) VALUES (?, ?, ?)
     ON CONFLICT(track_id) DO UPDATE SET plays = MAX(plays, excluded.plays),
       last_played_at = MAX(last_played_at, excluded.last_played_at)`,
  ).run(trackId, plays, lastPlayedAt);
}
