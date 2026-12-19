import type { OnboardingPolicy, Step, UnitRef } from '../model';
import { recommend, unmetRequirements } from './recommend';

export type GateVerdict = 'ok' | 'warn' | 'blocked' | 'unavailable';

export interface GateResult {
  verdict: GateVerdict;
  /** Earlier open steps and unmet prerequisites. Empty when verdict is 'ok'/'unavailable'. */
  missing: UnitRef[];
  /** What the journey would recommend instead. */
  expected: UnitRef | null;
}

/**
 * Can this step be started right now?
 * - unready unit: 'unavailable' (coming soon);
 * - passed unit (replay) or nothing missing: 'ok';
 * - otherwise 'warn' (soft gating) or 'blocked' (hard gating).
 */
export function checkGate(policy: OnboardingPolicy, step: Step, steps: readonly Step[]): GateResult {
  const expected = recommend(steps)?.step.ref ?? null;
  if (step.status === 'unavailable') return { verdict: 'unavailable', missing: [], expected };
  if (step.status === 'passed') return { verdict: 'ok', missing: [], expected };

  const missing: UnitRef[] = [];
  for (const s of steps) {
    if (s.index >= step.index) break;
    if (s.status === 'available' || s.status === 'in-progress') missing.push(s.ref);
  }
  for (const req of unmetRequirements(step, steps)) {
    if (!missing.some((m) => m.track === req.track && m.number === req.number)) missing.push(req);
  }
  if (missing.length === 0) return { verdict: 'ok', missing, expected };
  return { verdict: policy.gating === 'hard' ? 'blocked' : 'warn', missing, expected };
}
