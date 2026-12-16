/**
 * Analitik Grammar Engine (P2.4.2): statistik per pola dan rangkuman kesalahan.
 * Padanan WordStat/weakestFirst di index.ts untuk kosakata. Logika murni — pembacaan/penulisan
 * ke SQLite lewat `@japanize/database` grammarRepository.
 */
import type { GrammarMistake, GrammarMistakeKind, PatternStat } from '@japanize/shared';

export function newPatternStat(patternId: string): PatternStat {
  return { patternId, seen: 0, correct: 0, lastSeenAt: null };
}

export function recordPatternAttempt(stat: PatternStat, ok: boolean, at: Date = new Date()): PatternStat {
  return {
    ...stat,
    seen: stat.seen + 1,
    correct: stat.correct + (ok ? 1 : 0),
    lastSeenAt: at.toISOString(),
  };
}

/** 0..1; pola yang belum pernah dicoba dianggap 0 (belum ada bukti kelemahan). */
export function patternErrorRate(stat: PatternStat): number {
  return stat.seen > 0 ? 1 - stat.correct / stat.seen : 0;
}

/** Pola terlemah lebih dulu: error rate tertinggi, lalu paling sering dicoba, lalu id. */
export function weakestPatternsFirst(stats: readonly PatternStat[]): PatternStat[] {
  return [...stats].sort(
    (a, b) => patternErrorRate(b) - patternErrorRate(a) || b.seen - a.seen || a.patternId.localeCompare(b.patternId),
  );
}

export interface PatternMistakeSummary {
  patternId: string;
  count: number;
  kinds: Partial<Record<GrammarMistakeKind, number>>;
  /** waktu kesalahan terbaru (ISO) */
  lastAt: string;
}

export interface MistakeSummary {
  total: number;
  byKind: Partial<Record<GrammarMistakeKind, number>>;
  /** pola dengan kesalahan terbanyak lebih dulu */
  byPattern: PatternMistakeSummary[];
}

export function summarizeMistakes(mistakes: readonly GrammarMistake[]): MistakeSummary {
  const byKind: MistakeSummary['byKind'] = {};
  const patterns = new Map<string, PatternMistakeSummary>();
  for (const m of mistakes) {
    byKind[m.kind] = (byKind[m.kind] ?? 0) + 1;
    const entry = patterns.get(m.patternId) ?? { patternId: m.patternId, count: 0, kinds: {}, lastAt: m.at };
    entry.count += 1;
    entry.kinds[m.kind] = (entry.kinds[m.kind] ?? 0) + 1;
    if (m.at > entry.lastAt) entry.lastAt = m.at;
    patterns.set(m.patternId, entry);
  }
  return {
    total: mistakes.length,
    byKind,
    byPattern: [...patterns.values()].sort(
      (a, b) => b.count - a.count || (a.lastAt < b.lastAt ? 1 : a.lastAt > b.lastAt ? -1 : 0),
    ),
  };
}

export const MISTAKE_KIND_LABEL: Record<GrammarMistakeKind, string> = {
  order: 'urutan',
  pattern: 'pola',
  vocabulary: 'kata/kalimat',
  typo: 'ejaan',
  skipped: 'dilewati',
};
