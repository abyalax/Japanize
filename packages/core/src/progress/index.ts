/**
 * Util progres animasi (P3.3): bar progres teks dan tween nilai. Murni, tanpa timer — timer ada
 * di komponen Ink (apps/cli/src/components/quiz/Animated.tsx).
 */

/** Default glyph set untuk progressBar; dibuat sekali di modul supaya tidak dialokasikan ulang tiap panggilan. */
const DEFAULT_PROGRESS_GLYPHS: { full: string; empty: string } = { full: '█', empty: '░' };

/** Bar progres teks, mis. "███████░░░░░" untuk ratio 0.6 dan lebar 12. Ratio di-clamp ke 0..1. */
export function progressBar(
  ratio: number,
  width: number,
  glyphs: { full: string; empty: string } = DEFAULT_PROGRESS_GLYPHS,
): string {
  const w = Math.max(0, Math.floor(width));
  const r = Number.isFinite(ratio) ? Math.min(1, Math.max(0, ratio)) : 0;
  const filled = Math.round(r * w);
  return glyphs.full.repeat(filled) + glyphs.empty.repeat(w - filled);
}

/**
 * Nilai perantara dari `from` ke `to` dalam `steps` langkah, dengan kurva ease-out kubik.
 * Langkah terakhir selalu tepat `to`. steps < 1 menghasilkan [to].
 */
export function tweenSteps(from: number, to: number, steps: number): number[] {
  const n = Math.floor(steps);
  if (n < 1) return [to];
  const out: number[] = [];
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const eased = 1 - (1 - t) ** 3;
    out.push(i === n ? to : from + (to - from) * eased);
  }
  return out;
}

/** Tonggak streak yang memicu animasi perayaan. */
export const STREAK_MILESTONES: readonly number[] = [3, 5, 10, 20, 50];

/** Tonggak yang tepat tercapai oleh `streak`, atau null bila bukan tonggak. */
export function streakMilestone(streak: number): number | null {
  return STREAK_MILESTONES.includes(streak) ? streak : null;
}
