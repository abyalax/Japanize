import { newPatternStat } from '@japanize/core';
import type { GrammarPattern, PatternStat } from '@japanize/shared';
import { useQuery } from '@/data/context';
import type { Repositories } from '@/data/types';

export interface GrammarData {
  patterns: GrammarPattern[];
  /** satu entri per pola, yang belum dicoba seen = 0 */
  statOf: (patternId: string) => PatternStat;
  typo: boolean;
}

async function loadGrammar({ grammar, settings }: Repositories): Promise<GrammarData> {
  const [patterns, stats, stored] = await Promise.all([grammar.getPatterns(), grammar.getPatternStats(), settings.load()]);
  const byId = new Map(stats.map((stat) => [stat.patternId, stat]));
  return { patterns, statOf: (id) => byId.get(id) ?? newPatternStat(id), typo: stored.typo };
}

export const useGrammarData = () => useQuery(loadGrammar);
