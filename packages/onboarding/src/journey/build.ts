import { InvalidConfigError, InvalidUnitError } from '../errors';
import { isJlptLevel, JLPT_LEVELS, type JlptLevel, type PathStrategy, refKey, type UnitInfo } from '../model';
import type { TrackProvider } from '../ports';

export interface JourneyUnit {
  unit: UnitInfo;
  /** 1-based ordinal of this unit among its track's units inside its level. */
  round: number;
}

/** Reads and validates every provider. Units come back sorted by number inside each provider. */
export function collectUnits(providers: readonly TrackProvider[]): UnitInfo[][] {
  const seen = new Set<string>();
  for (const provider of providers) {
    if (seen.has(provider.id)) throw new InvalidConfigError(`Duplicate track provider id: "${provider.id}"`);
    seen.add(provider.id);
  }
  return providers.map((provider) => {
    const keys = new Set<string>();
    const units = provider.listUnits().map((unit) => {
      const { ref } = unit;
      if (ref.track !== provider.id) {
        throw new InvalidUnitError(`Provider "${provider.id}" returned a unit of track "${ref.track}"`);
      }
      if (!Number.isInteger(ref.number) || ref.number < 1) {
        throw new InvalidUnitError(`Unit number must be a positive integer: ${refKey(ref)}`);
      }
      if (keys.has(refKey(ref))) throw new InvalidUnitError(`Duplicate unit: ${refKey(ref)}`);
      keys.add(refKey(ref));
      if (!isJlptLevel(unit.level)) throw new InvalidUnitError(`Unknown JLPT level "${unit.level}" on ${refKey(ref)}`);
      return unit;
    });
    return units.sort((a, b) => a.ref.number - b.ref.number);
  });
}

/** Rank of each unit inside (provider, level): the "Unit N" of the interleaved strategy. */
function rankWithinLevel(units: readonly UnitInfo[]): JourneyUnit[] {
  const counters = new Map<JlptLevel, number>();
  return units.map((unit) => {
    const round = (counters.get(unit.level) ?? 0) + 1;
    counters.set(unit.level, round);
    return { unit, round };
  });
}

/**
 * Ordered journey: level first (N5 -> N1), then the path strategy inside the level.
 * - interleaved: round r = r-th unit of every track (provider order), then round r+1.
 * - by-track: every unit of the first track, then the second, ...
 */
export function buildJourney(providers: readonly TrackProvider[], strategy: PathStrategy): JourneyUnit[] {
  const perTrack = collectUnits(providers).map(rankWithinLevel);
  const ordered: JourneyUnit[] = [];

  for (const level of JLPT_LEVELS) {
    const inLevel = perTrack.map((units) => units.filter((entry) => entry.unit.level === level));
    if (strategy === 'by-track') {
      for (const units of inLevel) ordered.push(...units);
      continue;
    }
    const rounds = Math.max(0, ...inLevel.flatMap((units) => units.map((entry) => entry.round)));
    for (let round = 1; round <= rounds; round++) {
      for (const units of inLevel) {
        const entry = units.find((candidate) => candidate.round === round);
        if (entry) ordered.push(entry);
      }
    }
  }
  return ordered;
}
