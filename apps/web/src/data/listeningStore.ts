/**
 * Picked audio kept across reloads. A separate IndexedDB database, so large blobs do not change the
 * schema version shared with SQLite.
 */
import { type DBSchema, openDB } from 'idb';

interface AudioSchema extends DBSchema {
  files: { key: string; value: { name: string; blob: Blob } };
}

const KEPT = /\.(mp3|wav|ogg|m4a|json|txt)$/i;

const open = (dbName: string) =>
  openDB<AudioSchema>(dbName, 1, {
    upgrade: (db) => {
      db.createObjectStore('files', { keyPath: 'name' });
    },
  });

export const AUDIO_DB = 'japanize-audio';

/** Replaces the saved files in one transaction: on a full quota the previous set stays. */
export async function keepListeningFiles(files: readonly File[], dbName = AUDIO_DB): Promise<void> {
  const db = await open(dbName);
  try {
    const tx = db.transaction('files', 'readwrite');
    const done = tx.done;
    done.catch(() => {});
    await tx.store.clear();
    await Promise.all(files.filter((f) => KEPT.test(f.name)).map((f) => tx.store.put({ name: f.name, blob: f })));
    await done;
  } finally {
    db.close();
  }
}

export async function keptListeningFiles(dbName = AUDIO_DB): Promise<File[]> {
  const db = await open(dbName);
  try {
    return (await db.getAll('files')).map(({ name, blob }) => new File([blob], name, { type: blob.type }));
  } finally {
    db.close();
  }
}
