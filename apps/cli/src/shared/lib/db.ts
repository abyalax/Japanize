/**
 * Resolusi lokasi data & database, analog Store.default() di kosakata/core/config.py.
 *
 * Urutan pencarian folder data kosakata:
 *   1. argumen --data
 *   2. env JAPANIZE_DATA
 *   3. dataDir yang tersimpan di settings (bila pengguna pernah mengubahnya secara eksplisit)
 *   4. ./data (folder sample bawaan repo, disimpan ke settings sebagai path absolut setelah pertama kali digunakan)
 *
 * Fallback #4 dihitung relatif terhadap lokasi modul ini (import.meta.url), BUKAN process.cwd():
 * `japanize` bisa dijalankan dari folder mana saja (lihat index.tsx yang memuat .env dengan cara
 * yang sama), jadi resolve('data') relatif cwd gampang meleset dan membuat AppContext.dataDir
 * jadi null walau folder data/ di akar proyek benar-benar ada — sementara Settings tetap menampilkan
 * nilai bawaan 'data' apa adanya tanpa divalidasi, sehingga keduanya tampak "tidak sinkron".
 */
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type DB, loadSettings, openDatabase, saveSettings } from '@japanize/database';
import type { Deck } from '@japanize/shared';
import { DEFAULT_SETTINGS, ENV_DATA, ENV_HOME } from '@japanize/shared';

export function resolveHome(): string {
  return process.env[ENV_HOME] ?? join(homedir(), '.japanize');
}

export function resolveDbPath(): string {
  return join(resolveHome(), 'japanize.db');
}

/** Folder data/ bawaan di akar repo, dihitung dari lokasi modul ini, bukan cwd — lihat catatan di atas. */
const BUNDLED_DATA = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../data');

export interface AppContext {
  db: DB;
  dataDir: string | null;
  appRoot: string;
  deck?: Deck | null;
}

export function initContext(cliDataArg?: string): AppContext {
  const db = openDatabase(resolveDbPath());
  const settings = loadSettings(db);

  // settings.dataDir dianggap "tersimpan dari sesi sebelumnya" hanya bila berbeda dari nilai
  // bawaan ('data'); kalau tidak, DEFAULT_SETTINGS.dataDir ('data') akan selalu truthy dan
  // menutupi fallback #4 di bawah, bahkan pada instalasi yang belum pernah dipakai sama sekali.
  const savedDataDir = settings.dataDir && settings.dataDir !== DEFAULT_SETTINGS.dataDir ? settings.dataDir : null;

  // Resolve candidates to absolute paths for existence check
  const candidates = [
    cliDataArg ? resolve(cliDataArg) : null,
    process.env[ENV_DATA] ? resolve(process.env[ENV_DATA]) : null,
    savedDataDir ? resolve(savedDataDir) : null,
    BUNDLED_DATA,
  ];
  const dataDir = candidates.find((c): c is string => typeof c === 'string' && existsSync(c)) ?? null;

  // Simpan path absolut folder data bawaan ke settings begitu benar-benar dipakai, supaya nilai
  // yang ditampilkan di Settings konsisten dengan yang dipakai AppContext, dan pencarian
  // berikutnya tidak lagi bergantung pada cwd saat CLI dijalankan.
  if (dataDir === BUNDLED_DATA && !savedDataDir && !cliDataArg && !process.env[ENV_DATA]) {
    saveSettings(db, { ...settings, dataDir: BUNDLED_DATA });
  }

  const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../../');

  return { db, dataDir, appRoot };
}
