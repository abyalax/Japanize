import type { AnswerSpeedSample } from '../ports';

/**
 * Persentase jawaban benar, tanpa hint, dalam <= `thresholdSeconds` detik, dari seluruh jawaban (§7).
 * `undefined` bila tidak ada sampel sama sekali (bukan metrik quiz baru, hanya kecepatan — §2).
 */
export function fastRecallRate(samples: readonly AnswerSpeedSample[], thresholdSeconds: number): number | undefined {
  if (samples.length === 0) return undefined;
  const fast = samples.filter((s) => s.correct && s.hints === 0 && s.seconds <= thresholdSeconds).length;
  return (fast / samples.length) * 100;
}
