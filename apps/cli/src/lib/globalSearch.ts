import type { CardRecord } from '@japanize/database';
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

/**
 * Every card matching the query across all lessons. Exact matches come first, then fuzzy matches best first.
 * An empty query returns all cards in deck order. Results are never capped.
 */
export function searchAllCards(records: readonly CardRecord[], query: string, mode: SearchMode = 'auto'): CardRecord[] {
  const q = query.trim();
  if (!q) return [...records];
  const direction = resolveDirection(q, mode);
  const fuse = new Fuse(records, { keys: KEYS[direction], threshold: 0.35, ignoreLocation: true });
  const fuzzy = fuse.search(q).map(({ item }) => item);

  const lower = q.toLowerCase();
  const isExact = (r: CardRecord) => r.card.ja.toLowerCase() === lower || r.card.idn.toLowerCase() === lower;
  return [...fuzzy.filter(isExact), ...fuzzy.filter((r) => !isExact(r))];
}

/**
 * Scroll offset that keeps `cursor` inside a window of `pageSize` rows.
 * The offset only changes when needed, so moving within the visible window does not scroll.
 */
export function keepVisible(offset: number, cursor: number, total: number, pageSize: number): number {
  if (total <= 0 || pageSize <= 0) return 0;
  const maxOffset = Math.max(0, total - pageSize);
  let next = Math.min(Math.max(offset, 0), maxOffset);
  if (cursor < next) next = cursor;
  if (cursor >= next + pageSize) next = cursor - pageSize + 1;
  return Math.min(Math.max(next, 0), maxOffset);
}
