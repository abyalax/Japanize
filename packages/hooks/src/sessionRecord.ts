import { type QuizRun, resultAnswers, type StatsStore } from '@japanize/core';
import type { QuizSessionRecord, QuizSessionSummary } from '@japanize/shared';
import { formatLessons } from '@japanize/shared';

/** Bentuk simpan satu sesi quiz; mengosongkan penanda dirty pada `stats`. */
export function sessionRecord(run: QuizRun, summary: QuizSessionSummary, stats: StatsStore): QuizSessionRecord {
  return {
    startedAt: run.startedAt,
    finishedAt: new Date().toISOString(),
    direction: run.config.direction,
    mode: run.config.mode,
    lessons: formatLessons(run.config.lessons),
    summary,
    answers: run.results.flatMap(resultAnswers),
    wordStats: stats.drainDirty(),
  };
}
