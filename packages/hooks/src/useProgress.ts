/**
 * Hook statistik & progress (P1.5): statistik per kata (seen/correct), riwayat sesi, kata lemah.
 * Memuat dari SQLite lewat @japanize/database dan menyimpan sesi quiz yang selesai.
 */

import { type QuizRun, resultAnswers, StatsStore, type WeakCard } from '@japanize/core';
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
import type { Card, QuizSessionSummary } from '@japanize/shared';
import { formatLessons } from '@japanize/shared';
import { useCallback, useMemo, useRef, useState } from 'react';

const RECENT_SESSIONS = 10;
/** jendela jawaban untuk ringkasan mingguan (P3.4.2) */
const RECENT_DAYS = 7;

export interface ProgressTotals {
  answers: number;
  correct: number;
  /** 0..100 */
  accuracy: number;
  sessions: number;
}

export interface ProgressState {
  /** statistik dalam memori — berikan ke QuizRun / buildQuestions(--weak) */
  stats: StatsStore;
  totals: ProgressTotals;
  /** sesi terbaru lebih dulu */
  sessions: StoredQuizSession[];
  /** jawaban 7 hari terakhir, untuk ringkasan mingguan (P3.4.2) */
  recentAnswers: AnswerRecord[];
  /** kata yang paling sering salah, dibatasi pada `cards` */
  weakCards(cards: readonly Card[], limit?: number): WeakCard[];
  /** simpan sesi quiz yang sudah selesai/dihentikan; mengembalikan id sesi (null bila belum ada jawaban) */
  recordSession(run: QuizRun, summary: QuizSessionSummary): number | null;
  /** muat ulang dari database (mis. setelah kata diubah/dihapus atau saat membuka layar statistik) */
  refresh(): void;
}

interface Snapshot {
  stats: StatsStore;
  sessions: StoredQuizSession[];
  sessionCount: number;
  recentAnswers: AnswerRecord[];
}

function recentSince(now: number): string {
  return new Date(now - RECENT_DAYS * 86_400_000).toISOString();
}

function load(db: DB): Snapshot {
  return {
    stats: new StatsStore(getAllWordStats(db)),
    sessions: getRecentSessions(db, RECENT_SESSIONS),
    sessionCount: countSessions(db),
    recentAnswers: getAnswersSince(db, recentSince(Date.now())),
  };
}

export function useProgress(db: DB): ProgressState {
  const [snapshot, setSnapshot] = useState<Snapshot>(() => load(db));
  const latest = useRef(snapshot);
  latest.current = snapshot;

  const refresh = useCallback(() => setSnapshot(load(db)), [db]);

  const recordSession = useCallback(
    (run: QuizRun, summary: QuizSessionSummary): number | null => {
      if (run.results.length === 0) return null;
      const stats = latest.current.stats;
      const id = recordQuizSession(db, {
        startedAt: run.startedAt,
        finishedAt: new Date().toISOString(),
        direction: run.config.direction,
        mode: run.config.mode,
        lessons: formatLessons(run.config.lessons),
        summary,
        answers: run.results.flatMap(resultAnswers),
        wordStats: stats.drainDirty(),
      });
      setSnapshot((prev) => ({
        ...prev,
        sessions: getRecentSessions(db, RECENT_SESSIONS),
        sessionCount: countSessions(db),
        recentAnswers: getAnswersSince(db, recentSince(Date.now())),
      }));
      return id;
    },
    [db],
  );

  return useMemo<ProgressState>(() => {
    const answers = snapshot.stats.totalAnswers;
    const correct = snapshot.stats.totalCorrect;
    return {
      stats: snapshot.stats,
      totals: {
        answers,
        correct,
        accuracy: answers ? (correct / answers) * 100 : 0,
        sessions: snapshot.sessionCount,
      },
      sessions: snapshot.sessions,
      recentAnswers: snapshot.recentAnswers,
      weakCards: (cards, limit = 10) => snapshot.stats.weakList(cards, limit),
      recordSession,
      refresh,
    };
  }, [snapshot, recordSession, refresh]);
}
