/**
 * Pencarian kata dan teks (Fuse), dipakai CLI dan web. Diekspor lewat `@japanize/core/search`
 * supaya fuse.js hanya ikut ke pemakainya.
 */
import type { Card, Locale } from '@japanize/shared';
import Fuse, { type FuseOptionKey } from 'fuse.js';
import { meaningOf } from '../quiz/meaning.js';

export { type Meaning, meaningOf } from '../quiz/meaning.js';

/**
 * Which side is searched: `ja-meaning` searches the Japanese fields, `meaning-ja` searches the
 * meanings in the current locale.
 */
export type SearchDirection = 'ja-meaning' | 'meaning-ja';

/** `auto` picks the side from the query: kana/kanji searches Japanese, anything else searches meanings. */
export type SearchMode = 'auto' | SearchDirection;

type CardRecord = { card: Card };

const JA_KEYS: FuseOptionKey<CardRecord>[] = ['card.ja', 'card.jaVariants'];

/** Arti kartu pada locale aktif; kartu tanpa arti Inggris memakai arti Indonesia (lihat `meaningOf`). */
function meaningKeys(locale: Locale): FuseOptionKey<CardRecord>[] {
  return [
    { name: 'meaning', getFn: (record: CardRecord) => meaningOf(record.card, locale).text },
    { name: 'meaningVariants', getFn: (record: CardRecord) => [...meaningOf(record.card, locale).variants] },
  ];
}

function keysFor(direction: SearchDirection, locale: Locale): FuseOptionKey<CardRecord>[] {
  return direction === 'ja-meaning' ? JA_KEYS : meaningKeys(locale);
}

const KANA_OR_KANJI = /[\u3040-\u30ff\u3400-\u9fff\uff66-\uff9f]/;

/** The side a query should search. An explicit direction always wins over the query's script. */
export function resolveDirection(query: string, mode: SearchMode): SearchDirection {
  if (mode !== 'auto') return mode;
  return KANA_OR_KANJI.test(query) ? 'ja-meaning' : 'meaning-ja';
}

/** Fuzzy matches, best first. An empty query returns every item in its original order. */
export function searchItems<T>(items: readonly T[], query: string, keys: FuseOptionKey<T>[] | string[]): T[] {
  const q = query.trim();
  if (!q) return [...items];
  const fuse = new Fuse(items, { keys: keys as FuseOptionKey<T>[], threshold: 0.35, ignoreLocation: true });
  return fuse.search(q).map(({ item }) => item);
}

/** Filter a word list on both sides at once (the Words screen). */
export function filterCards<T extends CardRecord>(records: readonly T[], query: string, locale: Locale): T[] {
  return searchItems(records, query, [...JA_KEYS, ...meaningKeys(locale)]);
}

/**
 * Every card matching the query across all lessons. Exact matches come first, then fuzzy matches best first.
 * An empty query returns all cards in deck order. Results are never capped.
 */
export function searchAllCards<T extends CardRecord>(
  records: readonly T[],
  query: string,
  locale: Locale,
  mode: SearchMode = 'auto',
): T[] {
  const q = query.trim();
  if (!q) return [...records];
  const fuzzy = searchItems(records, q, keysFor(resolveDirection(q, mode), locale));

  const lower = q.toLowerCase();
  const isExact = (r: T) => r.card.ja.toLowerCase() === lower || meaningOf(r.card, locale).text.toLowerCase() === lower;
  return [...fuzzy.filter(isExact), ...fuzzy.filter((r) => !isExact(r))];
}
