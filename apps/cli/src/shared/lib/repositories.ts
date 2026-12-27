/** Adapter SQLite untuk kontrak repository milik @japanize/hooks. */
import {
  countSessions,
  type DB,
  getAllWordStats,
  getAnswersSince,
  getGrammarMistakes,
  getPatternStats,
  getRecentSessions,
  recordQuizSession,
} from '@japanize/database';
import type { GrammarStatsRepository, ProgressRepository } from '@japanize/hooks';

export function createProgressRepository(db: DB): ProgressRepository {
  return {
    getAllWordStats: () => getAllWordStats(db),
    getRecentSessions: (limit) => getRecentSessions(db, limit),
    countSessions: () => countSessions(db),
    getAnswersSince: (sinceIso) => getAnswersSince(db, sinceIso),
    recordQuizSession: (record) => recordQuizSession(db, record),
  };
}

export function createGrammarStatsRepository(db: DB): GrammarStatsRepository {
  return {
    getPatternStats: () => getPatternStats(db),
    getGrammarMistakes: (options) => getGrammarMistakes(db, options),
  };
}
