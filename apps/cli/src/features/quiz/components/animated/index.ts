/**
- * Komponen animasi Ink (P3.3): bar progres yang bergerak halus, skor yang menghitung naik, dan
- * perayaan streak pada tonggak. Kurva dan langkah dihitung di @japanize/core (tweenSteps,
- * progressBar, streakMilestone); komponen ini hanya menjalankan timer.
*/

export const BURST_COLORS = ['yellow', 'magenta', 'cyan', 'green', 'red'] as const;
export const BURST_FRAMES = 8;
export const FRAME_MS = 40;
export const BAR_STEPS = 6;

export { AnimatedBar } from './AnimatedBar';
export { AnimatedScore } from './AnimatedScore';
export { StreakBurst } from './StreakBurst';
