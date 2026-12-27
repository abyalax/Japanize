/**
 * Statistik & kesalahan Grammar Engine (P2.4) untuk layar /gstats.
 * Membaca repository yang di-inject sekali saat mount (data kecil).
 */

import { type MistakeSummary, newPatternStat, summarizeMistakes, weakestPatternsFirst } from '@japanize/core';
import type { GrammarMistake, GrammarPattern, PatternStat } from '@japanize/shared';
import { useMemo } from 'react';
import type { GrammarStatsRepository } from './repositories.js';

export interface GrammarStatsState {
  /** semua pola (yang belum pernah dicoba ikut, seen = 0), terlemah dulu */
  stats: PatternStat[];
  mistakes: MistakeSummary;
  recent: GrammarMistake[];
}

/** `repository` harus stabil antar render (bungkus dengan useMemo di host). */
export function useGrammarStats(
  repository: GrammarStatsRepository,
  patterns: readonly GrammarPattern[],
  recentLimit = 5,
): GrammarStatsState {
  return useMemo(() => {
    const byId = new Map(repository.getPatternStats().map((s) => [s.patternId, s] as const));
    const all = patterns.map((p) => byId.get(p.id) ?? newPatternStat(p.id));
    const log = repository.getGrammarMistakes({ limit: 500 });
    return {
      stats: weakestPatternsFirst(all),
      mistakes: summarizeMistakes(log),
      recent: log.slice(0, recentLimit),
    };
  }, [repository, patterns, recentLimit]);
}
