import { type JlptLevel, levelIndex, nearestReadyLevel, refKey, type Step, type UnitProgress, type UnitStatus } from '../model';
import type { JourneyUnit } from './build';

/** Levels that have at least one ready unit, easiest first. */
export function readyLevelsOf(units: readonly JourneyUnit[]): JlptLevel[] {
  const levels = new Set<JlptLevel>();
  for (const { unit } of units) if (unit.ready) levels.add(unit.level);
  return [...levels].sort((a, b) => levelIndex(a) - levelIndex(b));
}

/** The level actually used for skipping: the requested one, or the nearest ready level. */
export function effectiveStartLevel(units: readonly JourneyUnit[], requested: JlptLevel): JlptLevel {
  return nearestReadyLevel(requested, readyLevelsOf(units));
}

/**
 * Status precedence: unavailable > passed > skipped > in-progress > available.
 * Stored 'skipped'/'unavailable' are ignored: those two are always derived.
 * Progress of units no provider lists anymore never reaches here (orphans are ignored, not deleted).
 */
function resolveStatus(unit: JourneyUnit['unit'], stored: UnitProgress | undefined, startLevel: JlptLevel): UnitStatus {
  if (!unit.ready) return 'unavailable';
  if (stored?.status === 'passed') return 'passed';
  if (levelIndex(unit.level) < levelIndex(startLevel)) return 'skipped';
  if (stored?.status === 'in-progress') return 'in-progress';
  return 'available';
}

export function resolveSteps(journey: readonly JourneyUnit[], stored: readonly UnitProgress[], startLevel: JlptLevel): Step[] {
  const byKey = new Map(stored.map((p) => [refKey(p.ref), p]));
  const steps: Step[] = journey.map(({ unit, round }, index) => {
    const saved = byKey.get(refKey(unit.ref));
    return {
      index,
      ref: unit.ref,
      unit,
      status: resolveStatus(unit, saved, startLevel),
      attempts: saved?.attempts ?? 0,
      bestAccuracy: saved?.bestAccuracy ?? 0,
      lastAt: saved?.lastAt,
      round,
      isNext: false,
    };
  });
  return steps;
}
