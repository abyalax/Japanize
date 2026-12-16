/**
 * Statistik & kesalahan Grammar Engine (P2.4) untuk layar /gstats.
 * Membaca SQLite secara sinkron sekali saat mount (data kecil; better-sqlite3 sinkron).
 */

import { type MistakeSummary, newPatternStat, summarizeMistakes, weakestPatternsFirst } from '@japanize/core';
import { type DB, getGrammarMistakes, getPatternStats } from '@japanize/database';
import type { GrammarMistake, GrammarPattern, PatternStat } from '@japanize/shared';
import { useMemo } from 'react';

export interface GrammarStatsState {
  /** semua pola (yang belum pernah dicoba ikut, seen = 0), terlemah dulu */
  stats: PatternStat[];
  mistakes: MistakeSummary;
  recent: GrammarMistake[];
}

export function useGrammarStats(db: DB, patterns: readonly GrammarPattern[], recentLimit = 5): GrammarStatsState {
  return useMemo(() => {
    const byId = new Map(getPatternStats(db).map((s) => [s.patternId, s] as const));
    const all = patterns.map((p) => byId.get(p.id) ?? newPatternStat(p.id));
    const log = getGrammarMistakes(db, { limit: 500 });
    return {
      stats: weakestPatternsFirst(all),
      mistakes: summarizeMistakes(log),
      recent: log.slice(0, recentLimit),
    };
  }, [db, patterns, recentLimit]);
}
