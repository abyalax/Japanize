import { createCore, FLAG, failuresFlag, type OnboardingDeps, type StartPlan } from './engine-core';
import { createViews, type EngineViews, gateOf } from './engine-views';
import { type FlowContext, type FlowEvent, type FlowState, INITIAL_INTRO_STATE, transition } from './flow';
import { type JlptLevel, type PathStrategy, type Step, sameRef, type UnitRef, type UnitResult } from './model';
import { checkGate, evaluateAttempt, type GateResult, isJourneyCompleted, type Recommendation, stepAfter } from './policy';
import type { LaunchSpec } from './ports';
import { buildResultView, type ResultView } from './view';

export { FLAG, type OnboardingDeps, type StartPlan } from './engine-core';

/** The only object the UI talks to. */
export interface OnboardingEngine extends EngineViews {
  /** Ordered steps with status. Recomputed from providers + store on every call. */
  journey(): Step[];
  /** First ready, unfinished step (null when empty or everything is passed). */
  next(): Step | null;
  /** Like next(), plus why it was picked (for static `--json` output). */
  recommendation(): Recommendation | null;
  isCompleted(): boolean;
  launch(ref: UnitRef, mode?: string): LaunchSpec;
  gate(ref: UnitRef): GateResult;

  /** Applies the completion policy, persists via ProgressStore and moves the flow to 'result'. */
  recordResult(result: UnitResult): ResultView;

  state(): FlowState;
  dispatch(event: FlowEvent): FlowState;

  startPlan(): StartPlan;
  /** Persists the level; lower levels become 'skipped' (derived, so moving back down restores them). */
  setStartLevel(level: JlptLevel): StartPlan;
  strategy(): PathStrategy;
  setStrategy(strategy: PathStrategy): void;
  /** Wipes unit progress and flags (the UI asks for confirmation first) and restarts the intro. */
  resetProgress(): void;
}

/** The unit a flow state points at, if any. */
function refOf(state: FlowState): UnitRef | undefined {
  return 'ref' in state ? state.ref : undefined;
}

export function createOnboarding(deps: OnboardingDeps): OnboardingEngine {
  const core = createCore(deps);
  const { store, policy, snapshot, findStep, launchFor } = core;
  let flow: FlowState = store.flag(FLAG.seen) === '1' ? { name: 'roadmap' } : INITIAL_INTRO_STATE;

  const ctx: FlowContext = {
    hasContent: () => snapshot().steps.length > 0,
    defaultLevel: () => policy.startLevel,
    setStartLevel: (level) => {
      const plan = core.setStartLevel(level);
      return { fellBack: plan.fellBack, requested: plan.requested, effective: plan.effective };
    },
    markSeen: () => store.setFlag(FLAG.seen, '1'),
    gateFor: (ref) => {
      const { steps } = snapshot();
      const step = steps.find((s) => sameRef(s.ref, ref));
      return step ? checkGate(policy, step, steps) : undefined;
    },
    next: () => snapshot().recommendation?.step ?? null,
    stepAfter: (ref) => stepAfter(ref, snapshot().steps),
    isCompleted: () => isJourneyCompleted(snapshot().steps),
    launch: (ref, mode) => launchFor(findStep(snapshot().steps, ref), mode),
    markStarted: core.markStarted,
    toggleStrategy: () => core.setStrategy(core.strategy() === 'interleaved' ? 'by-track' : 'interleaved'),
  };

  /** Drops states that point at vanished units, and 'completed' once new content arrived. */
  function currentState(): FlowState {
    const { steps } = snapshot();
    const target = refOf(flow);
    if (target && !steps.some((s) => sameRef(s.ref, target))) flow = { name: 'roadmap' };
    if (flow.name === 'completed' && !isJourneyCompleted(steps)) flow = { name: 'roadmap' };
    return flow;
  }

  function recordResult(result: UnitResult): ResultView {
    const step = findStep(snapshot().steps, result.ref);
    const failuresKey = failuresFlag(step.ref);
    const evaluation = evaluateAttempt(policy, step.unit, result, store.get(step.ref), Number(store.flag(failuresKey) ?? 0) || 0);
    store.save(evaluation.next);
    if (evaluation.outcome !== 'incomplete') store.setFlag(failuresKey, String(evaluation.failuresInRow));

    const mode = flow.name === 'running' && sameRef(flow.ref, step.ref) ? flow.mode : undefined;
    const after = snapshot();
    const updated = findStep(after.steps, step.ref);
    const view = buildResultView({
      policy,
      step: updated,
      result,
      evaluation,
      mode,
      launch: launchFor(updated, mode),
      launchFor: (m) => launchFor(updated, m),
      next: after.recommendation?.step ?? null,
      following: stepAfter(step.ref, after.steps),
    });
    flow = { name: 'result', ref: step.ref, view };
    return view;
  }

  return {
    ...createViews(core),
    journey: () => snapshot().steps,
    next: () => snapshot().recommendation?.step ?? null,
    recommendation: () => snapshot().recommendation,
    isCompleted: () => isJourneyCompleted(snapshot().steps),
    launch: ctx.launch,
    gate: (ref) => gateOf(core, ref),
    recordResult,
    state: currentState,
    dispatch: (event) => {
      flow = transition(currentState(), event, ctx);
      return currentState();
    },
    startPlan: core.startPlan,
    setStartLevel: core.setStartLevel,
    strategy: core.strategy,
    setStrategy: core.setStrategy,
    resetProgress: () => {
      store.reset();
      flow = INITIAL_INTRO_STATE;
    },
  };
}
