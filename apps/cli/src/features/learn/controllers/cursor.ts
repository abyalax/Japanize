/** Helper kursor layar belajar (murni). */
import type { FlowState } from '@japanize/onboarding';
import type { LearnHost } from '../../../features/onboarding/host.js';
import { roadmapLines } from '../lib/format.js';

/** Batasi nilai kursor ke rentang [0, max]. */
export const clamp = (value: number, max: number): number => Math.max(0, Math.min(value, Math.max(0, max)));

/** Posisi awal kursor: level yang direkomendasikan di welcome, langkah berikutnya di peta. */
export function initialCursor(host: LearnHost, state: FlowState): number {
  if (state.name === 'welcome') {
    return Math.max(
      0,
      host.engine.welcome().levels.findIndex((l) => l.recommended),
    );
  }
  if (state.name === 'roadmap') {
    const { steps } = roadmapLines(host.engine.roadmap());
    return Math.max(
      0,
      steps.findIndex((s) => s.isNext),
    );
  }
  return 0;
}
