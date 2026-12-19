/** Own copy of the JLPT level union, so this package never imports @japanize/shared. */
export type JlptLevel = 'N5' | 'N4' | 'N3' | 'N2' | 'N1';

/** Easiest first: journeys are ordered by this list. */
export const JLPT_LEVELS: readonly JlptLevel[] = ['N5', 'N4', 'N3', 'N2', 'N1'];

export function isJlptLevel(value: unknown): value is JlptLevel {
  return typeof value === 'string' && (JLPT_LEVELS as readonly string[]).includes(value);
}

/** 0 for N5 ... 4 for N1. */
export function levelIndex(level: JlptLevel): number {
  return JLPT_LEVELS.indexOf(level);
}

/**
 * Nearest level that has ready content. Ties prefer the easier (lower) level.
 * Returns `requested` itself when it is ready, or when nothing at all is ready.
 */
export function nearestReadyLevel(requested: JlptLevel, readyLevels: readonly JlptLevel[]): JlptLevel {
  if (readyLevels.length === 0 || readyLevels.includes(requested)) return requested;
  const target = levelIndex(requested);
  let best = readyLevels[0] as JlptLevel;
  for (const level of readyLevels) {
    const dist = Math.abs(levelIndex(level) - target);
    const bestDist = Math.abs(levelIndex(best) - target);
    if (dist < bestDist || (dist === bestDist && levelIndex(level) < levelIndex(best))) best = level;
  }
  return best;
}
