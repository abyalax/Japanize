import type { OnboardingPolicy, PathStrategy, Step, TrackId } from '../model';
import { estimateMinutes, isJourneyCompleted, progressByTrack, type Recommendation, targetQuestions } from '../policy';
import type { LaunchSpec } from '../ports';
import type { DashboardView } from './types';

export function buildDashboardView(args: {
  steps: readonly Step[];
  policy: OnboardingPolicy;
  strategy: PathStrategy;
  labels: ReadonlyMap<TrackId, string>;
  recommendation: Recommendation | null;
  launchFor: (step: Step) => LaunchSpec;
  listeningFor: (step: Step) => { listening?: LaunchSpec };
}): DashboardView {
  const { steps, policy, strategy, labels, recommendation, launchFor, listeningFor } = args;
  const next = recommendation
    ? {
        step: recommendation.step,
        launch: launchFor(recommendation.step),
        ...listeningFor(recommendation.step),
        questions: targetQuestions(policy, recommendation.step.unit),
        estMinutes: estimateMinutes(policy, recommendation.step.unit),
        passAccuracy: policy.passAccuracy,
        reason: recommendation.reason,
      }
    : null;
  return {
    empty: steps.length === 0,
    completed: isJourneyCompleted(steps),
    strategy,
    next,
    progress: progressByTrack(steps, labels),
  };
}
