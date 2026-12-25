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
