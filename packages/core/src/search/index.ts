/**
 * Pencarian kata dan teks (Fuse), dipakai CLI dan web. Diekspor lewat `@japanize/core/search`
 * supaya fuse.js hanya ikut ke pemakainya.
 */
import type { Card } from '@japanize/shared';
import Fuse from 'fuse.js';

/** Which side is searched: JP -> ID searches Japanese fields, ID -> JP searches Indonesian ones. */
export type SearchDirection = 'ja-id' | 'id-ja';

/** `auto` picks the side from the query: kana/kanji searches Japanese, anything else searches Indonesian. */
export type SearchMode = 'auto' | SearchDirection;

const KEYS: Record<SearchDirection, string[]> = {
  'ja-id': ['card.ja', 'card.jaVariants'],
  'id-ja': ['card.idn', 'card.idVariants'],
};

const KANA_OR_KANJI = /[\u3040-\u30ff\u3400-\u9fff\uff66-\uff9f]/;

/** The side a query should search. An explicit direction always wins over the query's script. */
export function resolveDirection(query: string, mode: SearchMode): SearchDirection {
  if (mode !== 'auto') return mode;
  return KANA_OR_KANJI.test(query) ? 'ja-id' : 'id-ja';
}

/** Fuzzy matches, best first. An empty query returns every item in its original order. */
export function searchItems<T>(items: readonly T[], query: string, keys: string[]): T[] {
  const q = query.trim();
  if (!q) return [...items];
  const fuse = new Fuse(items, { keys, threshold: 0.35, ignoreLocation: true });
  return fuse.search(q).map(({ item }) => item);
}

/** Filter a word list on both sides at once (the Words screen). */
export function filterCards<T extends { card: Card }>(records: readonly T[], query: string): T[] {
  return searchItems(records, query, [...KEYS['ja-id'], ...KEYS['id-ja']]);
}

/**
 * Every card matching the query across all lessons. Exact matches come first, then fuzzy matches best first.
 * An empty query returns all cards in deck order. Results are never capped.
 */
export function searchAllCards<T extends { card: Card }>(records: readonly T[], query: string, mode: SearchMode = 'auto'): T[] {
  const q = query.trim();
  if (!q) return [...records];
  const fuzzy = searchItems(records, q, KEYS[resolveDirection(q, mode)]);

  const lower = q.toLowerCase();
  const isExact = (r: T) => r.card.ja.toLowerCase() === lower || r.card.idn.toLowerCase() === lower;
  return [...fuzzy.filter(isExact), ...fuzzy.filter((r) => !isExact(r))];
}
