import type { Core } from './engine-core';
import type { UnitRef } from './model';
import { checkGate } from './policy';
import {
  type BriefingView,
  buildBriefingView,
  buildDashboardView,
  buildDataSummary,
  buildRoadmapView,
  buildWelcomeView,
  type DashboardView,
  type RoadmapView,
  type WelcomeView,
} from './view';

export interface EngineViews {
  welcome(): WelcomeView;
  roadmap(): RoadmapView;
  dashboard(): DashboardView;
  briefing(ref: UnitRef, mode?: string): BriefingView;
}

/** Screen view-models, built from a fresh snapshot on every call. */
export function createViews(core: Core): EngineViews {
  const { policy, providers, labels, snapshot, findStep, launchFor, listeningFor } = core;
  return {
    welcome: () => {
      const snap = snapshot();
      return buildWelcomeView(buildDataSummary(providers, snap.steps), snap.steps, snap.effectiveFor(policy.startLevel));
    },
    roadmap: () => {
      const snap = snapshot();
      return buildRoadmapView({
        steps: snap.steps,
        strategy: core.strategy(),
        startLevel: { requested: snap.requested, effective: snap.effective },
        labels,
        next: snap.recommendation?.step ?? null,
      });
    },
    dashboard: () => {
      const snap = snapshot();
      return buildDashboardView({
        steps: snap.steps,
        policy,
        strategy: core.strategy(),
        labels,
        recommendation: snap.recommendation,
        launchFor: (step) => launchFor(step),
        listeningFor,
      });
    },
    briefing: (ref, mode) => {
      const { steps } = snapshot();
      const step = findStep(steps, ref);
      return { ...buildBriefingView({ step, steps, policy, mode, launch: launchFor(step, mode) }), ...listeningFor(step) };
    },
  };
}

export function gateOf(core: Core, ref: UnitRef) {
  const { steps } = core.snapshot();
  return checkGate(core.policy, core.findStep(steps, ref), steps);
}
