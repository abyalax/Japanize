import type { OnboardingPolicy, Step } from '../model';
import { checkGate, estimateMinutes, targetQuestions } from '../policy';
import type { LaunchSpec } from '../ports';
import type { BriefingView } from './types';

export function buildBriefingView(args: {
  step: Step;
  steps: readonly Step[];
  policy: OnboardingPolicy;
  mode?: string;
  launch: LaunchSpec;
}): BriefingView {
  const { step, steps, policy, mode, launch } = args;
  const gate = checkGate(policy, step, steps);
  return {
    step,
    questions: targetQuestions(policy, step.unit),
    estMinutes: estimateMinutes(policy, step.unit),
    passAccuracy: policy.passAccuracy,
    mode: mode ?? launch.mode,
    modes: launch.modes ?? [],
    launch,
    gate,
    canStart: gate.verdict === 'ok' || gate.verdict === 'warn',
  };
}
