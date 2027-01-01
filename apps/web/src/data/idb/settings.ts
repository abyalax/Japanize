import { DEFAULT_SETTINGS, type Settings } from '@japanize/shared';
import type { SettingsRepository } from '../types';
import { type Database, write } from './schema';

/** Web mulai dari pilihan ganda (cara yang paling nyaman di ponsel) dan sesi 10 soal. */
export const WEB_DEFAULT_SETTINGS: Settings = {
  ...DEFAULT_SETTINGS,
  mode: 'choice',
  // 0 di DEFAULT_SETTINGS berarti semua kata: terlalu panjang untuk sesi di ponsel
  count: 10,
  // mengikuti artboard Settings
  strict: false,
  timer: false,
};

/** Disimpan sebagai teks per key, sama seperti SQLite, supaya export/import sejalan. */
export function createSettingsRepository(db: Database): SettingsRepository {
  return {
    async load() {
      const stored = new Map((await db.getAll('settings')).map((row) => [row.key, row.value]));
      const entries = Object.entries(WEB_DEFAULT_SETTINGS).map(([key, fallback]) => {
        const raw = stored.get(key);
        if (raw === undefined) return [key, fallback];
        if (typeof fallback === 'number') return [key, Number(raw)];
        if (typeof fallback === 'boolean') return [key, raw === 'true'];
        return [key, raw];
      });
      return Object.fromEntries(entries) as Settings;
    },

    save: (settings) =>
      write(db, ['settings'], async (tx) => {
        const store = tx.objectStore('settings');
        for (const [key, value] of Object.entries(settings)) await store.put({ key, value: String(value) });
        // Simpan locale ke localStorage untuk lang attribute di index.html
        if (settings.locale) {
          try {
            localStorage.setItem('japanize.locale', settings.locale);
          } catch {}
        }
      }),
  };
}
