import { JLPT_LEVELS, type JlptLevel, type PathStrategy, type Step, type TrackId } from '../model';
import { isJourneyCompleted, precedingOpenStep } from '../policy';
import type { LevelSection, RoadmapBlock, RoadmapRow, RoadmapView, StartLevelInfo, StepHint } from './types';

function hintFor(step: Step, steps: readonly Step[]): StepHint | undefined {
  if (step.isNext) return { kind: 'next' };
  if (step.status === 'unavailable') return { kind: 'coming-soon' };
  if (step.status === 'skipped') return { kind: 'skipped-by-level' };
  if (step.status === 'available' || step.status === 'in-progress') {
    const before = precedingOpenStep(step, steps);
    if (before) return { kind: 'after', ref: before.ref };
  }
  return undefined;
}

function blocksFor(
  levelSteps: readonly Step[],
  strategy: PathStrategy,
  steps: readonly Step[],
  labels: ReadonlyMap<TrackId, string>,
): RoadmapBlock[] {
  const toRow = (step: Step): RoadmapRow => ({ step, hint: hintFor(step, steps) });

  if (strategy === 'by-track') {
    return [...labels].flatMap(([track, label]) => {
      const rows = levelSteps.filter((s) => s.ref.track === track).map(toRow);
      return rows.length > 0 ? [{ kind: 'track' as const, track, label, rows }] : [];
    });
  }

  const blocks: RoadmapBlock[] = [];
  for (const step of levelSteps) {
    const last = blocks[blocks.length - 1];
    if (last && last.round === step.round) last.rows.push(toRow(step));
    else blocks.push({ kind: 'round', round: step.round, rows: [toRow(step)] });
  }
  return blocks;
}

export function buildRoadmapView(args: {
  steps: readonly Step[];
  strategy: PathStrategy;
  startLevel: StartLevelInfo;
  labels: ReadonlyMap<TrackId, string>;
  next: Step | null;
}): RoadmapView {
  const { steps, strategy, startLevel, labels, next } = args;
  const sections: LevelSection[] = JLPT_LEVELS.map((level: JlptLevel) => {
    const levelSteps = steps.filter((s) => s.unit.level === level);
    return {
      level,
      hasUnits: levelSteps.length > 0,
      ready: levelSteps.some((s) => s.unit.ready),
      skipped: JLPT_LEVELS.indexOf(level) < JLPT_LEVELS.indexOf(startLevel.effective),
      isStart: level === startLevel.effective,
      blocks: blocksFor(levelSteps, strategy, steps, labels),
    };
  });
  return {
    strategy,
    empty: steps.length === 0,
    completed: isJourneyCompleted(steps),
    startLevel,
    sections,
    next,
  };
}
