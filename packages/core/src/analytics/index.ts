/**
 * Statistik dasar per kata. Versi penuh menyusul di Phase 2
 * (port dari kosakata/core/stats.py: Stats.record(), Stats.weak_cards()).
 */
import type { WordStat } from "@japanize/shared";

export function newWordStat(cardKey: string): WordStat {
  return { cardKey, seen: 0, correct: 0, lastSeenAt: null, dueAt: null };
}

export function recordAnswer(stat: WordStat, ok: boolean, at: Date = new Date()): WordStat {
  return {
    ...stat,
    seen: stat.seen + 1,
    correct: stat.correct + (ok ? 1 : 0),
    lastSeenAt: at.toISOString(),
  };
}

/** TODO(Phase 2): port logic "kata lemah" (weak_cards) dari stats.py — urut berdasar error rate. */
export function weakestFirst(stats: WordStat[]): WordStat[] {
  return [...stats].sort((a, b) => {
    const errRate = (s: WordStat) => (s.seen > 0 ? 1 - s.correct / s.seen : 0);
    return errRate(b) - errRate(a);
  });
}
