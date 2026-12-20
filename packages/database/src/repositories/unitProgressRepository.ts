/**
 * Progres onboarding (P6.2): tabel `unit_progress` + flag di `settings` (`onboarding.<key>`).
 *
 * Paket ini tidak meng-import @japanize/onboarding. `createSqliteProgressStore` mengembalikan objek yang
 * secara struktur memenuhi port `ProgressStore` milik paket itu, jadi adapter SQLite tinggal di sini
 * tanpa menambah dependensi baru.
 */
import type { DB } from '../client.js';

/** Sama dengan `UnitStatus` di @japanize/onboarding (disalin supaya tidak ada dependensi silang). */
export type StoredUnitStatus = 'passed' | 'in-progress' | 'available' | 'unavailable' | 'skipped';

export interface StoredUnitProgress {
  ref: { track: string; number: number };
  status: StoredUnitStatus;
  attempts: number;
  /** 0..1 */
  bestAccuracy: number;
  lastAt?: string;
}

/** Struktur yang sama dengan `ProgressStore` di @japanize/onboarding. */
export interface SqliteProgressStore {
  get(ref: { track: string; number: number }): StoredUnitProgress | undefined;
  save(progress: StoredUnitProgress): void;
  all(): StoredUnitProgress[];
  flag(key: string): string | undefined;
  setFlag(key: string, value: string): void;
  reset(): void;
}

/** Awalan key `settings` untuk flag onboarding. */
export const ONBOARDING_FLAG_PREFIX = 'onboarding.';

interface Row {
  track: string;
  number: number;
  status: StoredUnitStatus;
  attempts: number;
  best_accuracy: number;
  last_at: string | null;
}

function rowToProgress(row: Row): StoredUnitProgress {
  const progress: StoredUnitProgress = {
    ref: { track: row.track, number: row.number },
    status: row.status,
    attempts: row.attempts,
    bestAccuracy: row.best_accuracy,
  };
  if (row.last_at) progress.lastAt = row.last_at;
  return progress;
}

export function getUnitProgress(db: DB, ref: { track: string; number: number }): StoredUnitProgress | undefined {
  const row = db.prepare('SELECT * FROM unit_progress WHERE track = ? AND number = ?').get(ref.track, ref.number) as
    | Row
    | undefined;
  return row ? rowToProgress(row) : undefined;
}

export function getAllUnitProgress(db: DB): StoredUnitProgress[] {
  return (db.prepare('SELECT * FROM unit_progress ORDER BY track, number').all() as Row[]).map(rowToProgress);
}

/** Insert atau perbarui satu unit (kunci: track + nomor). */
export function saveUnitProgress(db: DB, progress: StoredUnitProgress): void {
  db.prepare(
    `INSERT INTO unit_progress (track, number, status, attempts, best_accuracy, last_at)
     VALUES (@track, @number, @status, @attempts, @bestAccuracy, @lastAt)
     ON CONFLICT(track, number) DO UPDATE SET
       status = excluded.status, attempts = excluded.attempts,
       best_accuracy = excluded.best_accuracy, last_at = excluded.last_at`,
  ).run({
    track: progress.ref.track,
    number: progress.ref.number,
    status: progress.status,
    attempts: progress.attempts,
    bestAccuracy: progress.bestAccuracy,
    lastAt: progress.lastAt ?? null,
  });
}

export function getOnboardingFlag(db: DB, key: string): string | undefined {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(`${ONBOARDING_FLAG_PREFIX}${key}`) as
    | { value: string }
    | undefined;
  return row?.value;
}

export function setOnboardingFlag(db: DB, key: string, value: string): void {
  db.prepare('INSERT INTO settings (key, value) VALUES (@key, @value) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(
    { key: `${ONBOARDING_FLAG_PREFIX}${key}`, value },
  );
}

/** Semua flag onboarding, tanpa awalan `onboarding.`. */
export function getAllOnboardingFlags(db: DB): Record<string, string> {
  const rows = db.prepare('SELECT key, value FROM settings WHERE key LIKE ? ORDER BY key').all(`${ONBOARDING_FLAG_PREFIX}%`) as {
    key: string;
    value: string;
  }[];
  return Object.fromEntries(rows.map((r) => [r.key.slice(ONBOARDING_FLAG_PREFIX.length), r.value]));
}

/** Hapus progres unit dan semua flag onboarding (pengaturan lain tidak disentuh). */
export function resetUnitProgress(db: DB): void {
  const tx = db.transaction(() => {
    db.prepare('DELETE FROM unit_progress').run();
    db.prepare('DELETE FROM settings WHERE key LIKE ?').run(`${ONBOARDING_FLAG_PREFIX}%`);
  });
  tx();
}

export function createSqliteProgressStore(db: DB): SqliteProgressStore {
  return {
    get: (ref) => getUnitProgress(db, ref),
    save: (progress) => saveUnitProgress(db, progress),
    all: () => getAllUnitProgress(db),
    flag: (key) => getOnboardingFlag(db, key),
    setFlag: (key, value) => setOnboardingFlag(db, key, value),
    reset: () => resetUnitProgress(db),
  };
}
