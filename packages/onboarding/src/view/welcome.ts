import { JLPT_LEVELS, type JlptLevel, type Step, type TrackId } from '../model';
import type { TrackProvider } from '../ports';
import type { DataSummary, LevelOption, WelcomeView } from './types';

export function buildDataSummary(providers: readonly TrackProvider[], steps: readonly Step[]): DataSummary {
  const tracks = providers.map((provider) => {
    const own = steps.filter((s) => s.ref.track === provider.id);
    return {
      track: provider.id as TrackId,
      label: provider.label,
      units: own.length,
      ready: own.filter((s) => s.unit.ready).length,
    };
  });
  const readyLevels = JLPT_LEVELS.filter((level) => steps.some((s) => s.unit.ready && s.unit.level === level));
  const readyUnits = tracks.reduce((sum, t) => sum + t.ready, 0);
  return {
    empty: steps.length === 0,
    noneReady: steps.length > 0 && readyUnits === 0,
    tracks,
    totalUnits: steps.length,
    readyUnits,
    readyLevels,
  };
}

export function buildWelcomeView(data: DataSummary, steps: readonly Step[], recommendedLevel: JlptLevel): WelcomeView {
  const levels: LevelOption[] = JLPT_LEVELS.map((level) => {
    const own = steps.filter((s) => s.unit.level === level);
    const readyCount = own.filter((s) => s.unit.ready).length;
    return {
      level,
      unitCount: own.length,
      readyCount,
      ready: readyCount > 0,
      recommended: level === recommendedLevel,
    };
  });
  return { data, levels, recommendedLevel };
}
