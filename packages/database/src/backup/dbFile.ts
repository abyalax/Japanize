/** Backup & restore of the raw SQLite database file (P4.4). */
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import type { DB } from '../client.js';

/**
 * Checkpoint the WAL then copy the live database file to `targetDir` with a timestamped name.
 * Safe to call while the app is running. Returns the backup file's path.
 */
export function backupDatabaseFile(db: DB, dbPath: string, targetDir: string): string {
  db.pragma('wal_checkpoint(TRUNCATE)');
  mkdirSync(targetDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const target = join(targetDir, `${basename(dbPath, '.db')}-${stamp}.db`);
  copyFileSync(dbPath, target);
  return target;
}

/**
 * Copy a backup file over `dbPath`. Must run before the database is opened — better-sqlite3
 * holds a single connection for the process lifetime, so this is meant for a CLI startup flag
 * (`--restore`), not a command while the app is already running.
 */
export function restoreDatabaseFile(backupPath: string, dbPath: string): void {
  if (!existsSync(backupPath)) throw new Error(`Backup tidak ditemukan: ${backupPath}`);
  mkdirSync(dirname(dbPath), { recursive: true });
  copyFileSync(backupPath, dbPath);
}
