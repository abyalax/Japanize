import type { Locale } from './index.js';

/** Bahasa yang tersedia. Tag lain (ja, fr, ...) jatuh ke 'en'. */
const PRIMARY_TO_LOCALE: Record<string, Locale> = {
  id: 'id',
  in: 'id', // kode lama Android/Java untuk Indonesia
  en: 'en',
};

export const FALLBACK_LOCALE: Locale = 'en';

/**
 * Pilih bahasa dari daftar tag BCP-47 (mis. ['id-ID', 'en-US']).
 * Tag pertama yang didukung menang; bila tidak ada yang cocok, pakai FALLBACK_LOCALE.
 */
export function detectLocale(tags: readonly string[]): Locale {
  for (const tag of tags) {
    const primary = tag.trim().toLowerCase().split(/[-_]/)[0] ?? '';
    const locale = PRIMARY_TO_LOCALE[primary];
    if (locale) return locale;
  }
  return FALLBACK_LOCALE;
}

type EnvLike = Record<string, string | undefined>;

/**
 * Ambil tag bahasa dari variabel lingkungan POSIX.
 * Contoh: LANG="id_ID.UTF-8" -> ["id-ID"]; LANGUAGE="id:en" -> ["id", "en"].
 */
export function languagesFromEnv(env: EnvLike): string[] {
  const sources = [env.LANGUAGE, env.LC_ALL, env.LC_MESSAGES, env.LANG];
  const tags: string[] = [];
  for (const source of sources) {
    if (!source) continue;
    for (const raw of source.split(':')) {
      const tag = raw.split(/[.@]/)[0]?.replace(/_/g, '-').trim() ?? '';
      if (tag && tag !== 'C' && tag !== 'POSIX' && !tags.includes(tag)) tags.push(tag);
    }
  }
  return tags;
}

/**
 * Bahasa sistem pengguna, paling spesifik dulu:
 * 1. navigator.languages (browser, dan Node 21+)
 * 2. variabel lingkungan LANGUAGE / LC_ALL / LC_MESSAGES / LANG (CLI)
 * 3. locale default runtime (Intl)
 * Aman dijalankan di browser: tidak memakai `process` atau `node:*` secara langsung.
 */
export function systemLanguages(): string[] {
  const g = globalThis as {
    navigator?: { languages?: readonly string[]; language?: string };
    process?: { env?: EnvLike };
    Intl?: typeof Intl;
  };

  const fromNavigator = g.navigator?.languages?.length ? [...g.navigator.languages] : [];
  if (fromNavigator.length > 0) return fromNavigator;
  if (g.navigator?.language) return [g.navigator.language];

  const fromEnv = languagesFromEnv(g.process?.env ?? {});
  if (fromEnv.length > 0) return fromEnv;

  const intlLocale = g.Intl?.DateTimeFormat().resolvedOptions().locale;
  return intlLocale ? [intlLocale] : [];
}
