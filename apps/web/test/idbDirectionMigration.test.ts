import 'fake-indexeddb/auto';
import { openDB } from 'idb';
import { describe, expect, it } from 'vitest';
import { openDatabase } from '@/data/idb/schema';

/** Database v7 minimal: hanya store yang disentuh migrasi v8. */
async function createV7(name: string) {
  const db = await openDB(name, 7, {
    upgrade(database) {
      database.createObjectStore('settings', { keyPath: 'key' });
      database.createObjectStore('quiz_sessions', { keyPath: 'id', autoIncrement: true });
    },
  });
  await db.put('settings', { key: 'direction', value: 'id-ja' });
  await db.put('settings', { key: 'mode', value: 'type' });
  await db.add('quiz_sessions', {
    startedAt: '2026-12-01T00:00:00Z',
    finishedAt: '2026-12-01T00:05:00Z',
    direction: 'ja-id',
    mode: 'type',
    lessons: 'all',
    summary: null,
  });
  await db.add('quiz_sessions', {
    startedAt: '2026-12-02T00:00:00Z',
    finishedAt: null,
    direction: 'mixed',
    mode: 'choice',
    lessons: 'all',
    summary: null,
  });
  db.close();
}

describe('migrasi v8: nama arah quiz', () => {
  it('mengganti arah lama di settings dan sesi, nilai lain tidak disentuh', async () => {
    const name = `migrate-v8-${Math.random().toString(36).slice(2)}`;
    await createV7(name);

    const db = await openDatabase(name);
    const direction = await db.get('settings', 'direction');
    const mode = await db.get('settings', 'mode');
    const sessions = await db.getAll('quiz_sessions');
    db.close();

    expect(direction?.value).toBe('meaning-ja');
    expect(mode?.value).toBe('type');
    expect(sessions.map((s) => s.direction)).toEqual(['ja-meaning', 'mixed']);
  });
});
