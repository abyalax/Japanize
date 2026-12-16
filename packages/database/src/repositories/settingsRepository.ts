import type { Settings } from '@japanize/shared';
import { DEFAULT_SETTINGS } from '@japanize/shared';
import type { DB } from '../client.js';

export function loadSettings(db: DB): Settings {
  const rows = db.prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[];
  const stored = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const merged: Settings = { ...DEFAULT_SETTINGS };
  for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[]) {
    if (!(key in stored)) continue;
    const raw = stored[key];
    const defaultVal = DEFAULT_SETTINGS[key];
    if (typeof defaultVal === 'number') merged[key] = Number(raw) as Settings[keyof Settings];
    else if (typeof defaultVal === 'boolean') merged[key] = (raw === 'true') as Settings[keyof Settings];
    else merged[key] = raw as Settings[keyof Settings];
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
