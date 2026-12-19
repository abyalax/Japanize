import type { OnboardingPolicy, Step, UnitResult } from '../model';
import type { AttemptEvaluation } from '../policy';
import type { LaunchSpec } from '../ports';
import type { ResultOption, ResultView } from './types';

/** Palette command that re-drills the weak items of the last session. */
export const RETRY_COMMAND = '/retry';

export function buildResultView(args: {
  policy: OnboardingPolicy;
  step: Step;
  result: UnitResult;
  evaluation: AttemptEvaluation;
  mode?: string;
  /** Launch spec of the session that just ended (carries `easierMode`). */
  launch: LaunchSpec;
  launchFor: (mode?: string) => LaunchSpec;
  next: Step | null;
  /** First open step after this unit (target of "continue without passing"). */
  following: Step | null;
}): ResultView {
  const { policy, step, result, evaluation, launch, launchFor, next, following } = args;
  const weak = result.weak ?? [];
  const easier = launch.easierMode;
  const options: ResultOption[] = [];

  if (evaluation.outcome === 'passed') {
    options.push({ id: 'continue', recommended: true });
    if (weak.length > 0) options.push({ id: 'retry-weak', command: RETRY_COMMAND });
  } else if (evaluation.outcome === 'incomplete') {
    options.push({ id: 'resume', recommended: true, command: launchFor(args.mode).command });
  } else {
    const easierFirst = Boolean(easier) && evaluation.failuresInRow >= policy.failuresBeforeEasierMode;
    const easierOption: ResultOption | null = easier
      ? { id: 'easier-mode', mode: easier, command: launchFor(easier).command, recommended: easierFirst }
      : null;
    const retryOption: ResultOption =
      weak.length > 0
        ? { id: 'retry-weak', command: RETRY_COMMAND, recommended: !easierFirst }
        : { id: 'retry', command: launchFor(args.mode).command, recommended: !easierFirst };
    if (easierFirst && easierOption) options.push(easierOption, retryOption);
    else options.push(retryOption, ...(easierOption ? [easierOption] : []));
    if (policy.gating === 'soft' && following) options.push({ id: 'continue-anyway', discouraged: true });
  }
  options.push({ id: 'map' });

  return {
    ref: step.ref,
    step,
    outcome: evaluation.outcome,
    total: result.total,
    correct: result.correct,
    accuracy: evaluation.accuracy,
    targetAccuracy: policy.passAccuracy,
    attempt: evaluation.next.attempts,
    failuresInRow: evaluation.failuresInRow,
    bestStreak: result.bestStreak,
    weak,
    mode: args.mode,
    next,
    options,
  };
}
