export { resolveDirection, type SearchDirection, type SearchMode, searchAllCards } from '@japanize/core/search';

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
