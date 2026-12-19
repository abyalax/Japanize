import type { JlptLevel } from './levels';
import type { TrackId } from './unit';

export type PathStrategy = 'interleaved' | 'by-track';
export type GatingMode = 'soft' | 'hard';

export interface OnboardingPolicy {
  strategy: PathStrategy;
  gating: GatingMode;
  startLevel: JlptLevel;
  /** 0..1 */
  passAccuracy: number;
  minQuestions: Partial<Record<TrackId, number>>;
  failuresBeforeEasierMode: number;
}
