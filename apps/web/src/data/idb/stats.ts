import type { QuizSessionRecord, StoredQuizSession } from '@japanize/shared';
import type { SessionWithAnswers, StatsRepository } from '../types';
import { type Database, type JapanizeSchema, type WriteTransaction, write } from './schema';

/** Sama dengan packages/database. */
export const MAX_SESSIONS = 200;

const withId = (row: JapanizeSchema['quiz_sessions']['value']) => row as StoredQuizSession;

/** Buang sesi terlama beserta jawabannya (padanan ON DELETE CASCADE). */
async function prune(tx: WriteTransaction): Promise<void> {
  const sessions = tx.objectStore('quiz_sessions');
  const ids = await sessions.getAllKeys();
  for (const id of ids.slice(0, Math.max(0, ids.length - MAX_SESSIONS))) {
    await sessions.delete(id);
    const answers = tx.objectStore('quiz_answers');
    for (const key of await answers.index('sessionId').getAllKeys(id)) await answers.delete(key);
  }
}

async function record(tx: WriteTransaction, { answers, wordStats, ...session }: QuizSessionRecord): Promise<number> {
  const sessionId = await tx.objectStore('quiz_sessions').add(session);
  for (const answer of answers) await tx.objectStore('quiz_answers').add({ ...answer, sessionId: sessionId as number });
  for (const stat of wordStats) await tx.objectStore('word_stats').put({ ...stat });
  await prune(tx);
  return sessionId as number;
}

export function createStatsRepository(db: Database): StatsRepository {
  return {
    getWordStat: (cardKey) => db.get('word_stats', cardKey),
    getAllWordStats: () => db.getAll('word_stats'),
    upsertWordStat: async (stat) => {
      await db.put('word_stats', stat);
    },
    recordQuizSession: (session) => write(db, ['quiz_sessions', 'quiz_answers', 'word_stats'], (tx) => record(tx, session)),

    async getRecentSessions(limit = 10) {
      return (await db.getAll('quiz_sessions')).reverse().slice(0, limit).map(withId);
    },
    countSessions: () => db.count('quiz_sessions'),

    async getAnswersSince(sinceIso) {
      const rows = await db.getAllFromIndex('quiz_answers', 'answeredAt', IDBKeyRange.lowerBound(sinceIso));
      return rows.map(({ cardKey, verdict, points, answeredAt }) => ({ cardKey, verdict, points, answeredAt }));
    },

    async getAllSessionsWithAnswers(): Promise<SessionWithAnswers[]> {
      const [sessions, rows] = await Promise.all([db.getAll('quiz_sessions'), db.getAll('quiz_answers')]);
      return sessions.map(withId).map((session) => ({
        ...session,
        answers: rows.filter((r) => r.sessionId === session.id).map(({ id: _id, sessionId: _session, ...answer }) => answer),
      }));
    },

    async sessionExists(wanted) {
      const keys = ['startedAt', 'finishedAt', 'direction', 'mode', 'lessons'] as const;
      return (await db.getAll('quiz_sessions')).some((row) => keys.every((key) => row[key] === wanted[key]));
    },

    deleteAll: () =>
      write(db, ['quiz_sessions', 'quiz_answers', 'word_stats'], async (tx) => {
        await tx.objectStore('quiz_answers').clear();
        await tx.objectStore('quiz_sessions').clear();
        await tx.objectStore('word_stats').clear();
      }),
  };
}
