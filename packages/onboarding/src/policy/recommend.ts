import { refKey, type Step, sameRef, type UnitRef } from '../model';

export type RecommendReason = 'first-unfinished' | 'resume' | 'requires-ignored';

export interface Recommendation {
  step: Step;
  reason: RecommendReason;
}

const isOpen = (s: Step) => s.status === 'available' || s.status === 'in-progress';

/** Prerequisites still blocking a step: ready units that are neither passed nor skipped. Unready ones are ignored. */
export function unmetRequirements(step: Step, steps: readonly Step[]): UnitRef[] {
  const byKey = new Map(steps.map((s) => [refKey(s.ref), s]));
  const unmet: UnitRef[] = [];
  for (const req of step.unit.requires ?? []) {
    const target = byKey.get(refKey(req));
    if (target && !sameRef(target.ref, step.ref) && isOpen(target)) unmet.push(target.ref);
  }
  return unmet;
}

/**
 * First ready, unfinished step whose prerequisites are met. Unready, passed and skipped steps are skipped.
 * If prerequisites form a deadlock, falls back to the first unfinished step so the user is never stuck.
 */
export function recommend(steps: readonly Step[]): Recommendation | null {
  const open = steps.filter(isOpen);
  const free = open.find((s) => unmetRequirements(s, steps).length === 0);
  const picked = free ?? open[0];
  if (!picked) return null;
  const reason: RecommendReason = !free ? 'requires-ignored' : picked.status === 'in-progress' ? 'resume' : 'first-unfinished';
  return { step: picked, reason };
}

/** Closest earlier step the user would be expected to finish first ("disarankan setelah ..."). */
export function precedingOpenStep(step: Step, steps: readonly Step[]): Step | undefined {
  for (let i = step.index - 1; i >= 0; i--) {
    const candidate = steps[i];
    if (candidate && isOpen(candidate)) return candidate;
  }
  return undefined;
}

/** First open step after `ref` in journey order (used by "continue without passing"). */
export function stepAfter(ref: UnitRef, steps: readonly Step[]): Step | null {
  const at = steps.findIndex((s) => sameRef(s.ref, ref));
  if (at < 0) return null;
  return steps.slice(at + 1).find(isOpen) ?? null;
}
