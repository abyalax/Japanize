import { InvalidResultError } from '../errors';
import type { OnboardingPolicy, Step, TrackId, UnitInfo, UnitProgress, UnitResult } from '../model';
import { FALLBACK_MIN_QUESTIONS, SECONDS_PER_QUESTION } from './defaults';

/**
 * Questions needed for a result to count (and the `-n` the launch command should use).
 * Capped by the unit's item count so small units are not impossible to pass.
 */
export function targetQuestions(policy: OnboardingPolicy, unit: UnitInfo): number {
  const wanted = policy.minQuestions[unit.ref.track] ?? FALLBACK_MIN_QUESTIONS;
  return unit.itemCount > 0 ? Math.min(wanted, unit.itemCount) : wanted;
}

export function estimateMinutes(policy: OnboardingPolicy, unit: UnitInfo): number {
  if (unit.estMinutes !== undefined) return unit.estMinutes;
  return Math.max(1, Math.ceil((targetQuestions(policy, unit) * SECONDS_PER_QUESTION) / 60));
}

export function validateResult(result: UnitResult): void {
  const { total, correct } = result;
  if (!Number.isInteger(total) || !Number.isInteger(correct) || total < 0 || correct < 0 || correct > total) {
    throw new InvalidResultError(`Invalid result: ${correct}/${total}`);
  }
}

export type AttemptOutcome = 'passed' | 'failed' | 'incomplete';

export interface AttemptEvaluation {
  outcome: AttemptOutcome;
  accuracy: number;
  /** The progress record to persist. */
  next: UnitProgress;
  /** Consecutive failed attempts after this result (0 after a pass, unchanged when incomplete). */
  failuresInRow: number;
}

/**
 * Applies the completion policy to one finished (or stopped) session.
 * - fewer answers than the target => 'incomplete': unit becomes in-progress, no attempt is counted;
 * - accuracy >= passAccuracy => 'passed' (never downgraded later);
 * - otherwise 'failed': attempt counted, unit stays in-progress.
 */
export function evaluateAttempt(
  policy: OnboardingPolicy,
  unit: UnitInfo,
  result: UnitResult,
  previous: UnitProgress | undefined,
  previousFailures: number,
): AttemptEvaluation {
  validateResult(result);
  const accuracy = result.total > 0 ? result.correct / result.total : 0;
  const wasPassed = previous?.status === 'passed';
  const base = {
    ref: unit.ref,
    attempts: previous?.attempts ?? 0,
    bestAccuracy: previous?.bestAccuracy ?? 0,
  };

  if (result.total < targetQuestions(policy, unit)) {
    const next: UnitProgress = { ...base, status: wasPassed ? 'passed' : 'in-progress', lastAt: result.at };
    return { outcome: 'incomplete', accuracy, next, failuresInRow: previousFailures };
  }

  const passed = accuracy + 1e-9 >= policy.passAccuracy;
  const next: UnitProgress = {
    ref: unit.ref,
    attempts: base.attempts + 1,
    bestAccuracy: Math.max(base.bestAccuracy, accuracy),
    status: passed || wasPassed ? 'passed' : 'in-progress',
    lastAt: result.at,
  };
  return { outcome: passed ? 'passed' : 'failed', accuracy, next, failuresInRow: passed ? 0 : previousFailures + 1 };
}

export interface TrackProgress {
  track: TrackId;
  label: string;
  passed: number;
  /** Ready units that are not skipped by the start level. */
  total: number;
  skipped: number;
  unavailable: number;
}

export function progressByTrack(steps: readonly Step[], labels: ReadonlyMap<TrackId, string>): TrackProgress[] {
  return [...labels].map(([track, label]) => {
    const own = steps.filter((s) => s.ref.track === track);
    return {
      track,
      label,
      passed: own.filter((s) => s.status === 'passed').length,
      total: own.filter((s) => s.status !== 'unavailable' && s.status !== 'skipped').length,
      skipped: own.filter((s) => s.status === 'skipped').length,
      unavailable: own.filter((s) => s.status === 'unavailable').length,
    };
  });
}

/** Every ready, non-skipped unit is passed (and there is at least one). */
export function isJourneyCompleted(steps: readonly Step[]): boolean {
  const active = steps.filter((s) => s.status !== 'unavailable' && s.status !== 'skipped');
  return active.length > 0 && active.every((s) => s.status === 'passed');
}
