import type { Track } from './types.js';

export interface TrackProgress {
  plays: number;
  lastPlayedAt: string;
}

/** Objek polos agar bisa disimpan di SQLite (CLI) maupun IndexedDB (web). */
export type ListeningProgress = Readonly<Record<string, TrackProgress>>;

/** Panggil hanya saat trek selesai diputar sampai habis. */
export function markCompleted(progress: ListeningProgress, id: string, now: Date): ListeningProgress {
  return { ...progress, [id]: { plays: (progress[id]?.plays ?? 0) + 1, lastPlayedAt: now.toISOString() } };
}

export function summarize(tracks: readonly Pick<Track, 'id'>[], progress: ListeningProgress): { total: number; heard: number } {
  return { total: tracks.length, heard: tracks.filter((t) => progress[t.id]).length };
}
