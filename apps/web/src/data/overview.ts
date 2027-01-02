import { srs } from '@japanize/core';
import { createDashboard, type DailyActivity, localDateKey, type OverviewView } from '@japanize/dashboard';
import { summarize } from '@japanize/listening';
import { accumulateDailyActivity, cardKey, computeDeckStats, computeWeakItems, deckLabel } from '@japanize/shared';
import type { Repositories } from './types';

const isCorrect = (verdict: string) => verdict === 'correct' || verdict === 'close';

/** Laporan overview yang sama dengan `/stats` di CLI, dihitung dari IndexedDB. */
export async function loadOverview({ vocabulary, stats, grammar, listening }: Repositories): Promise<OverviewView> {
  const [cards, wordStats, sessions, attempts, tracks, played] = await Promise.all([
    vocabulary.getCards(),
    stats.getAllWordStats(),
    stats.getAllSessionsWithAnswers(),
    grammar.getAttemptsSince(new Date(0).toISOString()),
    listening.index(),
    listening.progress(),
  ]);
  const now = new Date();
  const tz = now.getTimezoneOffset();
  const byKey = new Map(wordStats.map((stat) => [stat.cardKey, stat]));
  const live = cards.flatMap((card) => byKey.get(cardKey(card)) ?? []);
  const answers = sessions.flatMap((session) => session.answers);
  const log = [
    ...answers.map((a) => ({ at: a.answeredAt, track: 'lesson', verdict: a.verdict, seconds: a.seconds })),
    ...attempts.map((a) => ({ at: a.at, track: 'grammar', verdict: a.verdict, seconds: 0 })),
  ];
  const newestFirst = [...sessions].reverse();

  const view = createDashboard({
    now: () => now,
    tzOffsetMinutes: tz,
    sources: {
      listening: { summary: () => summarize(tracks, played) },
      profile: { profile: () => ({ displayName: '' }) },
      activity: {
        activity(range) {
          const days = new Map<string, DailyActivity>();
          for (const { at, track, verdict, seconds } of log) {
            const date = localDateKey(new Date(at), tz);
            if (date < range.from || date > range.to) continue;
            accumulateDailyActivity(days, date, track, isCorrect(verdict), seconds);
          }
          return [...days.values()];
        },
        answerSpeed: (range) =>
          answers.flatMap((a) => {
            const date = localDateKey(new Date(a.answeredAt), tz);
            if (date < range.from || date > range.to) return [];
            return [{ seconds: a.seconds, correct: a.verdict === 'correct', hints: a.hintsUsed }];
          }),
      },
      sessions: {
        count: () => sessions.length,
        sessions: ({ limit, offset }) =>
          newestFirst.slice(offset, offset + limit).map((s) => ({
            id: String(s.id),
            startedAt: s.startedAt,
            deckLabel: deckLabel(s.lessons),
            mode: s.mode,
            total: s.answers.length,
            correct: s.answers.filter((a) => isCorrect(a.verdict)).length,
            activeSeconds: s.answers.reduce((sum, a) => sum + a.seconds, 0),
          })),
      },
      decks: {
        decks: () => computeDeckStats(cards, byKey),
        weakItems: (limit) => computeWeakItems(cards, byKey, limit),
      },
      // overview hanya butuh jumlah yang jatuh tempo; forecast milik tab Review CLI
      review: {
        dueNow: (at) => live.filter((s) => srs.isDue(s, at)).length,
        dueByDay: () => [],
        oldestOverdueDays: () => undefined,
      },
    },
  }).view();

  if (view.kind !== 'overview') throw new Error(`Unexpected report: ${view.kind}`);
  return view;
}
