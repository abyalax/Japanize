/**
 * Kontrak penyimpanan yang di-inject ke hook. Implementasinya milik host (CLI: SQLite),
 * sehingga paket ini tidak bergantung pada @japanize/database dan aman untuk browser.
 *
 * Semua method sinkron, mengikuti better-sqlite3. Host dengan penyimpanan async (IndexedDB)
 * harus memuat data ke memori dulu, atau kontrak ini diubah saat data layer web dibuat.
 */
import type { AnswerRecord, GrammarMistake, PatternStat, QuizSessionRecord, StoredQuizSession, WordStat } from '@japanize/shared';

export interface ProgressRepository {
  getAllWordStats(): WordStat[];
  getRecentSessions(limit: number): StoredQuizSession[];
  countSessions(): number;
  getAnswersSince(sinceIso: string): AnswerRecord[];
  /** mengembalikan id sesi */
  recordQuizSession(record: QuizSessionRecord): number;
}

export interface GrammarStatsRepository {
  getPatternStats(): PatternStat[];
  getGrammarMistakes(options: { limit: number }): GrammarMistake[];
}
