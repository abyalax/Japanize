import type { CardRecord } from '@japanize/database';
import Fuse from 'fuse.js';

/** Which side the query is typed in: JP -> ID searches Japanese fields, ID -> JP searches Indonesian ones. */
export type SearchDirection = 'ja-id' | 'id-ja';

const KEYS: Record<SearchDirection, string[]> = {
  'ja-id': ['card.ja', 'card.jaVariants'],
  'id-ja': ['card.idn', 'card.idVariants'],
};

/**
 * Every card matching the query across all lessons, best match first.
 * An empty query returns all cards in deck order. Results are never capped.
 */
export function searchAllCards(records: readonly CardRecord[], query: string, direction: SearchDirection): CardRecord[] {
  const q = query.trim();
  if (!q) return [...records];
  const fuse = new Fuse(records, { keys: KEYS[direction], threshold: 0.35, ignoreLocation: true });
  return fuse.search(q).map(({ item }) => item);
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
