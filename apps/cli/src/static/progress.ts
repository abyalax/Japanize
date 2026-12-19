/**
 * ProgressState tanpa React (padanan packages/hooks/src/useProgress.ts) untuk runner statis.
 * Memakai repository dan StatsStore yang sama; bedanya hanya state-nya objek biasa, dan jam bisa
 * dibekukan (--now) sehingga jadwal SRS / "kata jatuh tempo" bisa diuji tanpa menunggu.
 */
import { type QuizRun, resultAnswers, StatsStore } from '@japanize/core';
import {
  type AnswerRecord,
  countSessions,
  type DB,
  getAllWordStats,
  getAnswersSince,
  getRecentSessions,
  recordQuizSession,
  type StoredQuizSession,
} from '@japanize/database';
import type { ProgressState } from '@japanize/hooks';
import { type Card, formatLessons, type QuizSessionSummary, type Verdict, type WordStat } from '@japanize/shared';

const RECENT_SESSIONS = 10;
const RECENT_DAYS = 7;

/** StatsStore yang memakai jam runtime sebagai default `at`/`now` (bukan new Date()). */
export class ClockedStats extends StatsStore {
  constructor(
    initial: Iterable<WordStat>,
    private readonly clock: () => Date,
  ) {
    super(initial);
  }

  override record(key: string, ok: boolean, at: Date = this.clock()): void {
    super.record(key, ok, at);
  }

  override recordVerdict(key: string, verdict: Verdict, hints = 0, at: Date = this.clock()): void {
    super.recordVerdict(key, verdict, hints, at);
  }

  override dueCards(cards: Iterable<Card>, limit = Number.POSITIVE_INFINITY, now: Date = this.clock()): Card[] {
    return super.dueCards(cards, limit, now);
  }

  override dueCount(cards: Iterable<Card>, now: Date = this.clock()): number {
    return super.dueCount(cards, now);
  }
}

interface Snapshot {
  stats: ClockedStats;
  sessions: StoredQuizSession[];
  sessionCount: number;
  recentAnswers: AnswerRecord[];
}

export function createHeadlessProgress(db: DB, now: () => Date): ProgressState {
  const recentSince = (): string => new Date(now().getTime() - RECENT_DAYS * 86_400_000).toISOString();
  const load = (): Snapshot => ({
    stats: new ClockedStats(getAllWordStats(db), now),
    sessions: getRecentSessions(db, RECENT_SESSIONS),
    sessionCount: countSessions(db),
    recentAnswers: getAnswersSince(db, recentSince()),
  });

  let snapshot = load();

  return {
    get stats() {
      return snapshot.stats;
    },
    get totals() {
      const answers = snapshot.stats.totalAnswers;
      const correct = snapshot.stats.totalCorrect;
      return { answers, correct, accuracy: answers ? (correct / answers) * 100 : 0, sessions: snapshot.sessionCount };
    },
    get sessions() {
      return snapshot.sessions;
    },
    get recentAnswers() {
      return snapshot.recentAnswers;
    },
    weakCards: (cards, limit = 10) => snapshot.stats.weakList(cards, limit),
    recordSession(run: QuizRun, summary: QuizSessionSummary): number | null {
      if (run.results.length === 0) return null;
      const id = recordQuizSession(db, {
        startedAt: run.startedAt,
        finishedAt: now().toISOString(),
        direction: run.config.direction,
        mode: run.config.mode,
        lessons: formatLessons(run.config.lessons),
        summary,
        answers: run.results.flatMap(resultAnswers),
        wordStats: snapshot.stats.drainDirty(),
      });
      snapshot = {
        ...snapshot,
        sessions: getRecentSessions(db, RECENT_SESSIONS),
        sessionCount: countSessions(db),
        recentAnswers: getAnswersSince(db, recentSince()),
      };
      return id;
    },
    refresh() {
      snapshot = load();
    },
  };
}
