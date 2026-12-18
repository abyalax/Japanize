/**
 * Resolusi lokasi data & database, analog Store.default() di kosakata/core/config.py.
 *
 * Urutan pencarian folder data kosakata:
 *   1. argumen --data
 *   2. env JAPANIZE_DATA
 *   3. dataDir yang tersimpan di settings (dari sesi sebelumnya)
 *   4. ./data (folder sample bawaan repo, disimpan ke settings setelah pertama kali digunakan)
 */
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { type DB, loadSettings, openDatabase, saveSettings } from '@japanize/database';
import type { Deck } from '@japanize/shared';
import { ENV_DATA, ENV_HOME } from '@japanize/shared';

export function resolveHome(): string {
  return process.env[ENV_HOME] ?? join(homedir(), '.japanize');
}

export function resolveDbPath(): string {
  return join(resolveHome(), 'japanize.db');
}

export interface AppContext {
  db: DB;
  dataDir: string | null;
  deck?: Deck | null;
}

export function initContext(cliDataArg?: string): AppContext {
  const db = openDatabase(resolveDbPath());
  const settings = loadSettings(db);

  // Resolve candidates to absolute paths for existence check
  const dataFallback = resolve('data');
  const candidates = [
    cliDataArg ? resolve(cliDataArg) : null,
    process.env[ENV_DATA] ? resolve(process.env[ENV_DATA]) : null,
    settings.dataDir ? resolve(settings.dataDir) : null,
    dataFallback,
  ];
  const dataDir = candidates.find((c): c is string => typeof c === 'string' && existsSync(c)) ?? null;

  // Save 'data/' to settings if it was used as the default fallback
  if (dataDir === dataFallback && !settings.dataDir && !cliDataArg && !process.env[ENV_DATA]) {
    saveSettings(db, { ...settings, dataDir: 'data' });
  }

  return { db, dataDir };
}
