import type { Settings } from '@japanize/shared';
import { DEFAULT_SETTINGS } from '@japanize/shared';
import type { DB } from '../client.js';

export function loadSettings(db: DB): Settings {
  const rows = db.prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[];
  const stored = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const merged: Settings = { ...DEFAULT_SETTINGS };
  // Ditulis lewat Record<string, string | number | boolean>: TS tidak bisa membuktikan assignment aman saat
  // Settings punya properti bertipe campuran (number/boolean/string) diakses lewat `keyof` generik.
  const mergedRecord = merged as unknown as Record<string, string | number | boolean>;
  for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[]) {
    if (!(key in stored)) continue;
    const raw = stored[key];
    const defaultVal = DEFAULT_SETTINGS[key];
    if (typeof defaultVal === 'number') mergedRecord[key] = Number(raw);
    else if (typeof defaultVal === 'boolean') mergedRecord[key] = raw === 'true';
    else mergedRecord[key] = raw;
  }
  return merged;
}

export function saveSettings(db: DB, settings: Settings): void {
  const insert = db.prepare(
    'INSERT INTO settings (key, value) VALUES (@key, @value) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
  );
  const tx = db.transaction(() => {
    for (const [key, value] of Object.entries(settings)) {
      insert.run({ key, value: String(value) });
    }
  });
  tx();
}

/** Identitas di header dashboard; disimpan di `settings` tetapi bukan bagian dari tipe Settings. */
export const PROFILE_KEYS = ['profile.name', 'profile.handle'] as const;
export type ProfileKey = (typeof PROFILE_KEYS)[number];

export function getSettingValue(db: DB, key: string): string | undefined {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined;
  return row?.value;
}

export function setSettingValue(db: DB, key: string, value: string): void {
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(
    key,
    value,
  );
}
