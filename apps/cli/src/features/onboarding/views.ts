/**
 * View onboarding sebagai objek JSON untuk runner statis (`japanize run learn|path|welcome|level`).
 * Notasi unit mengikuti paket: "lesson:1".
 */
import {
  type BriefingView,
  type OnboardingEngine,
  type ResultView,
  type RoadmapView,
  refKey,
  type Step,
  type TrackProgress,
  type WelcomeView,
} from '@japanize/onboarding';

function stepJson(step: Step): Record<string, unknown> {
  return {
    unit: refKey(step.ref),
    track: step.ref.track,
    number: step.ref.number,
    title: step.unit.title,
    level: step.unit.level,
    status: step.status,
    ready: step.unit.ready,
    attempts: step.attempts,
    bestAccuracy: step.bestAccuracy,
    round: step.round,
  };
}

const progressJson = (progress: readonly TrackProgress[]): Record<string, unknown> =>
  Object.fromEntries(progress.map((p) => [p.track, `${p.passed}/${p.total}`]));

export function resultJson(view: ResultView): Record<string, unknown> {
  return {
    unit: refKey(view.ref),
    outcome: view.outcome,
    total: view.total,
    correct: view.correct,
    accuracy: view.accuracy,
    targetAccuracy: view.targetAccuracy,
    attempt: view.attempt,
    failuresInRow: view.failuresInRow,
    bestStreak: view.bestStreak ?? null,
    weak: view.weak.map((w) => ({ label: w.label, gloss: w.gloss ?? null })),
    next: view.next ? refKey(view.next.ref) : null,
    options: view.options.map((o) => ({
      id: o.id,
      recommended: o.recommended ?? false,
      discouraged: o.discouraged ?? false,
      command: o.command ?? null,
    })),
  };
}

export function briefingJson(view: BriefingView): Record<string, unknown> {
  return {
    unit: refKey(view.step.ref),
    title: view.step.unit.title,
    questions: view.questions,
    estMinutes: view.estMinutes,
    passAccuracy: view.passAccuracy,
    mode: view.mode ?? null,
    modes: view.modes,
    launch: view.launch.command,
    listening: view.listening?.command ?? null,
    gate: { verdict: view.gate.verdict },
    canStart: view.canStart,
  };
}

/** `japanize run learn`: langkah berikutnya + progres per track (bentuk 5.8 di docs/onboarding/onboarding-plan.md). */
export function learnView(engine: OnboardingEngine, extra: Record<string, unknown> = {}): Record<string, unknown> {
  const dashboard = engine.dashboard();
  const plan = engine.startPlan();
  return {
    kind: 'learn',
    empty: dashboard.empty,
    completed: dashboard.completed,
    next: dashboard.next
      ? {
          unit: refKey(dashboard.next.step.ref),
          title: dashboard.next.step.unit.title,
          level: dashboard.next.step.unit.level,
          launch: dashboard.next.launch.command,
          listening: dashboard.next.listening?.command ?? null,
          mode: dashboard.next.launch.mode ?? null,
          questions: dashboard.next.questions,
          estMinutes: dashboard.next.estMinutes,
          passAccuracy: dashboard.next.passAccuracy,
          reason: dashboard.next.reason,
        }
      : null,
    progress: progressJson(dashboard.progress),
    strategy: dashboard.strategy,
    startLevel: { requested: plan.requested, effective: plan.effective },
    ...extra,
  };
}

function roadmapRows(view: RoadmapView): Record<string, unknown>[] {
  return view.sections.map((section) => ({
    level: section.level,
    hasUnits: section.hasUnits,
    ready: section.ready,
    skipped: section.skipped,
    isStart: section.isStart,
    blocks: section.blocks.map((block) => ({
      kind: block.kind,
      round: block.round ?? null,
      track: block.track ?? null,
      label: block.label ?? null,
      rows: block.rows.map((row) => ({ ...stepJson(row.step), hint: row.hint?.kind ?? null })),
    })),
  }));
}

/** `japanize run path`: peta belajar. */
export function pathView(engine: OnboardingEngine): Record<string, unknown> {
  const view = engine.roadmap();
  return {
    kind: 'path',
    empty: view.empty,
    completed: view.completed,
    strategy: view.strategy,
    startLevel: { requested: view.startLevel.requested, effective: view.startLevel.effective },
    next: view.next ? refKey(view.next.ref) : null,
    levels: roadmapRows(view),
  };
}

export function welcomeJson(view: WelcomeView): Record<string, unknown> {
  return {
    kind: 'welcome',
    empty: view.data.empty,
    noneReady: view.data.noneReady,
    totalUnits: view.data.totalUnits,
    readyUnits: view.data.readyUnits,
    readyLevels: view.data.readyLevels,
    tracks: view.data.tracks.map((t) => ({ track: t.track, label: t.label, units: t.units, ready: t.ready })),
    recommendedLevel: view.recommendedLevel,
    levels: view.levels.map((l) => ({
      level: l.level,
      units: l.unitCount,
      ready: l.ready,
      readyUnits: l.readyCount,
      recommended: l.recommended,
    })),
  };
}

export function levelView(engine: OnboardingEngine): Record<string, unknown> {
  const plan = engine.startPlan();
  return {
    kind: 'level',
    requested: plan.requested,
    effective: plan.effective,
    fellBack: plan.fellBack,
    readyLevels: plan.readyLevels,
    skippedLevels: plan.skippedLevels,
    next: plan.next ? refKey(plan.next.ref) : null,
  };
}
