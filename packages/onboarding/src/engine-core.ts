import { InvalidConfigError, UnknownUnitError } from './errors';
import { buildJourney, effectiveStartLevel, readyLevelsOf, resolveSteps } from './journey';
import {
  isJlptLevel,
  JLPT_LEVELS,
  type JlptLevel,
  type OnboardingPolicy,
  type PathStrategy,
  refKey,
  type Step,
  sameRef,
  type TrackId,
  type UnitRef,
} from './model';
import { mergePolicy, type Recommendation, recommend, targetQuestions } from './policy';
import type { Clock, LaunchSpec, ProgressStore, TrackProvider } from './ports';

/** Store flag keys (the SQLite adapter maps them to `settings` rows named `onboarding.<key>`). */
export const FLAG = {
  seen: 'seen',
  strategy: 'strategy',
  startLevel: 'startLevel',
} as const;

export const failuresFlag = (ref: UnitRef) => `failures.${ref.track}.${ref.number}`;

export interface StartPlan {
  /** What the user picked (persisted even if it has no content yet). */
  requested: JlptLevel;
  /** Level used for skipping: `requested`, or the nearest level with ready content. */
  effective: JlptLevel;
  fellBack: boolean;
  readyLevels: JlptLevel[];
  /** Levels below `effective`: their unpassed units show as 'skipped'. */
  skippedLevels: JlptLevel[];
  next: Step | null;
}

export interface OnboardingDeps {
  providers: TrackProvider[];
  store: ProgressStore;
  policy?: Partial<OnboardingPolicy>;
  /** Injectable for tests and `--now`. */
  now?: Clock;
}

export interface Snapshot {
  steps: Step[];
  requested: JlptLevel;
  effective: JlptLevel;
  recommendation: Recommendation | null;
  readyLevels: JlptLevel[];
  /** Effective level for an arbitrary requested level (the policy default, for the welcome screen). */
  effectiveFor(level: JlptLevel): JlptLevel;
}

/** Shared internals of the engine: derives the journey from providers + store on every call. */
export function createCore(deps: OnboardingDeps) {
  const { providers, store } = deps;
  const now: Clock = deps.now ?? (() => new Date());
  const policy = mergePolicy(deps.policy);
  const providerById = new Map<TrackId, TrackProvider>();
  for (const provider of providers) {
    if (providerById.has(provider.id)) throw new InvalidConfigError(`Duplicate track provider id: "${provider.id}"`);
    providerById.set(provider.id, provider);
  }
  const labels = new Map<TrackId, string>(providers.map((p) => [p.id, p.label]));

  const strategy = (): PathStrategy => {
    const saved = store.flag(FLAG.strategy);
    return saved === 'interleaved' || saved === 'by-track' ? saved : policy.strategy;
  };
  const requestedLevel = (): JlptLevel => {
    const saved = store.flag(FLAG.startLevel);
    return isJlptLevel(saved) ? saved : policy.startLevel;
  };

  function snapshot(): Snapshot {
    const units = buildJourney(providers, strategy());
    const requested = requestedLevel();
    const effective = effectiveStartLevel(units, requested);
    const steps = resolveSteps(units, store.all(), effective);
    const recommendation = recommend(steps);
    if (recommendation) recommendation.step.isNext = true;
    return {
      steps,
      requested,
      effective,
      recommendation,
      readyLevels: readyLevelsOf(units),
      effectiveFor: (level) => effectiveStartLevel(units, level),
    };
  }

  function findStep(steps: readonly Step[], ref: UnitRef): Step {
    const step = steps.find((s) => sameRef(s.ref, ref));
    if (!step) throw new UnknownUnitError(`Unknown unit: ${refKey(ref)}`);
    return step;
  }

  function launchFor(step: Step, mode?: string): LaunchSpec {
    const provider = providerById.get(step.ref.track);
    if (!provider) throw new UnknownUnitError(`No provider for track "${step.ref.track}"`);
    return provider.launch(step.ref, { mode, questions: targetQuestions(policy, step.unit) });
  }

  /** `{ listening }` bila provider punya latihan menyimak untuk unit ini, selain itu objek kosong. */
  function listeningFor(step: Step): { listening?: LaunchSpec } {
    const listening = providerById.get(step.ref.track)?.listening?.(step.ref);
    return listening ? { listening } : {};
  }

  function startPlan(): StartPlan {
    const snap = snapshot();
    const effectiveIndex = JLPT_LEVELS.indexOf(snap.effective);
    return {
      requested: snap.requested,
      effective: snap.effective,
      fellBack: snap.requested !== snap.effective,
      readyLevels: snap.readyLevels,
      skippedLevels: JLPT_LEVELS.filter((_, i) => i < effectiveIndex),
      next: snap.recommendation?.step ?? null,
    };
  }

  function setStartLevel(level: JlptLevel): StartPlan {
    if (!isJlptLevel(level)) throw new InvalidConfigError(`Unknown JLPT level "${level}"`);
    store.setFlag(FLAG.startLevel, level);
    return startPlan();
  }

  /** Marks the unit in-progress when a session is launched (never downgrades 'passed'). */
  function markStarted(ref: UnitRef): void {
    const previous = store.get(ref);
    if (previous?.status === 'passed') return;
    store.save({
      ref,
      status: 'in-progress',
      attempts: previous?.attempts ?? 0,
      bestAccuracy: previous?.bestAccuracy ?? 0,
      lastAt: now().toISOString(),
    });
  }

  const setStrategy = (value: PathStrategy) => store.setFlag(FLAG.strategy, value);

  return {
    store,
    providers,
    policy,
    labels,
    strategy,
    setStrategy,
    snapshot,
    findStep,
    launchFor,
    listeningFor,
    startPlan,
    setStartLevel,
    markStarted,
  };
}

export type Core = ReturnType<typeof createCore>;
