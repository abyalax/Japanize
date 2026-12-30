import type { UnitProgress, UnitProgressRepository } from '../types';
import { type Database, type UnitRow, write } from './schema';

/** Flag onboarding menumpang di store settings, sama seperti SQLite. */
const PREFIX = 'onboarding.';

const toProgress = ({ track, number, ...rest }: UnitRow): UnitProgress => ({ ref: { track, number }, ...rest });

export function createUnitProgressRepository(db: Database): UnitProgressRepository {
  return {
    async get({ track, number }) {
      const row = await db.get('unit_progress', [track, number]);
      return row && toProgress(row);
    },
    async save({ ref, ...progress }) {
      await db.put('unit_progress', { ...ref, ...progress });
    },
    all: async () => (await db.getAll('unit_progress')).map(toProgress),
    flag: async (key) => (await db.get('settings', PREFIX + key))?.value,
    async flags() {
      const rows = (await db.getAll('settings')).filter((row) => row.key.startsWith(PREFIX));
      return Object.fromEntries(rows.map((row) => [row.key.slice(PREFIX.length), row.value]));
    },
    async setFlag(key, value) {
      await db.put('settings', { key: PREFIX + key, value });
    },
    reset: () =>
      write(db, ['unit_progress', 'settings'], async (tx) => {
        await tx.objectStore('unit_progress').clear();
        const settings = tx.objectStore('settings');
        for (const key of await settings.getAllKeys()) if (key.startsWith(PREFIX)) await settings.delete(key);
      }),
  };
}
