import type { UnitStatus } from './progress';
import type { UnitInfo, UnitRef } from './unit';

/** One unit placed in the journey, with its resolved status. */
export interface Step {
  /** 0-based position in the journey. */
  index: number;
  ref: UnitRef;
  unit: UnitInfo;
  status: UnitStatus;
  attempts: number;
  /** 0..1 */
  bestAccuracy: number;
  lastAt?: string;
  /** Ordinal of the unit round inside its level ("Unit 2"). Used by `interleaved`; kept for `by-track` too. */
  round: number;
  /** true for the single step next() points at. */
  isNext: boolean;
}
