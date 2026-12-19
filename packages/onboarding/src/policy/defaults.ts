import { InvalidConfigError } from '../errors';
import { isJlptLevel, type OnboardingPolicy } from '../model';

export const DEFAULT_POLICY: OnboardingPolicy = {
  strategy: 'interleaved',
  gating: 'soft',
  startLevel: 'N5',
  passAccuracy: 0.8,
  minQuestions: { lesson: 10, grammar: 5, sentences: 10 },
  failuresBeforeEasierMode: 2,
};

/** Used for tracks that have no entry in `minQuestions`. */
export const FALLBACK_MIN_QUESTIONS = 10;

/** Rough time estimate: questions x 45 seconds, shown as "±". */
export const SECONDS_PER_QUESTION = 45;

export function mergePolicy(partial?: Partial<OnboardingPolicy>): OnboardingPolicy {
  const policy: OnboardingPolicy = {
    ...DEFAULT_POLICY,
    ...stripUndefined(partial ?? {}),
    minQuestions: { ...DEFAULT_POLICY.minQuestions, ...(partial?.minQuestions ?? {}) },
  };
  if (!(policy.passAccuracy > 0 && policy.passAccuracy <= 1)) {
    throw new InvalidConfigError(`passAccuracy must be in (0, 1], got ${policy.passAccuracy}`);
  }
  if (!Number.isInteger(policy.failuresBeforeEasierMode) || policy.failuresBeforeEasierMode < 1) {
    throw new InvalidConfigError(`failuresBeforeEasierMode must be an integer >= 1, got ${policy.failuresBeforeEasierMode}`);
  }
  if (!isJlptLevel(policy.startLevel)) throw new InvalidConfigError(`Unknown startLevel "${policy.startLevel}"`);
  if (policy.strategy !== 'interleaved' && policy.strategy !== 'by-track') {
    throw new InvalidConfigError(`Unknown strategy "${policy.strategy}"`);
  }
  if (policy.gating !== 'soft' && policy.gating !== 'hard') {
    throw new InvalidConfigError(`Unknown gating "${policy.gating}"`);
  }
  for (const [track, count] of Object.entries(policy.minQuestions)) {
    if (count !== undefined && (!Number.isInteger(count) || count < 1)) {
      throw new InvalidConfigError(`minQuestions.${track} must be an integer >= 1, got ${count}`);
    }
  }
  return policy;
}

function stripUndefined<T extends object>(value: T): T {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as T;
}
