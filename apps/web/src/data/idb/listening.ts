/** Progres menyimak plus indeks trek terakhir (id dan pelajaran saja; audionya tidak disimpan). */
import type { ListeningRepository } from '../types';
import { type Database, write } from './schema';

const INDEX_KEY = 'listening.index';

export function createListeningRepository(db: Database): ListeningRepository {
  return {
    progress: async () =>
      Object.fromEntries(
        (await db.getAll('listening_progress')).map(({ trackId, plays, lastPlayedAt }) => [trackId, { plays, lastPlayedAt }]),
      ),
    record: (trackId, now = new Date()) =>
      write(db, ['listening_progress'], async (tx) => {
        const store = tx.objectStore('listening_progress');
        const plays = ((await store.get(trackId))?.plays ?? 0) + 1;
        await store.put({ trackId, plays, lastPlayedAt: now.toISOString() });
      }),
    index: async () => JSON.parse((await db.get('meta', INDEX_KEY))?.value ?? '[]'),
    saveIndex: async (tracks) => {
      const value = JSON.stringify(tracks.map(({ id, lesson }) => ({ id, lesson })));
      await db.put('meta', { key: INDEX_KEY, value });
    },
  };
}
