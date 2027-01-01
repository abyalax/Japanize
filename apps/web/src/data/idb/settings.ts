import { DEFAULT_SETTINGS, type Settings } from '@japanize/shared';
import { setLocale } from '@/lib/i18n';
import type { SettingsRepository } from '../types';
import { type Database, write } from './schema';

/** Web mulai dari pilihan ganda (cara yang paling nyaman di ponsel) dan sesi 10 soal. */
export const WEB_DEFAULT_SETTINGS: Settings = {
  ...DEFAULT_SETTINGS,
  mode: 'choice',
  // 0 di DEFAULT_SETTINGS berarti semua kata: terlalu panjang untuk sesi di ponsel
  count: 10,
  // UI web sejak awal berbahasa Inggris
  locale: 'en',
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
      const settings = Object.fromEntries(entries) as Settings;
      setLocale(settings.locale);
      return settings;
    },

    save: (settings) =>
      write(db, ['settings'], async (tx) => {
        const store = tx.objectStore('settings');
        for (const [key, value] of Object.entries(settings)) await store.put({ key, value: String(value) });
        setLocale(settings.locale);
      }),
  };
}
