import type { UnitRef } from './unit';

export type UnitStatus = 'passed' | 'in-progress' | 'available' | 'unavailable' | 'skipped';

export interface UnitResult {
  ref: UnitRef;
  total: number;
  correct: number;
  /** ISO timestamp. */
  at: string;
  /** Best streak of the session, shown on the result screen. */
  bestStreak?: number;
  /** Weak items of the session ("kata lemah"), already formatted by the host. */
  weak?: WeakItem[];
}

export interface WeakItem {
  label: string;
  gloss?: string;
}

/**
 * What the ProgressStore persists. The engine only writes 'passed' | 'in-progress' | 'available';
 * 'skipped' and 'unavailable' are derived at read time (level choice / content readiness).
 */
export interface UnitProgress {
  ref: UnitRef;
  status: UnitStatus;
  attempts: number;
  /** 0..1 */
  bestAccuracy: number;
  lastAt?: string;
}
