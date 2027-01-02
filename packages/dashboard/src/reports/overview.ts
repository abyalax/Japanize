import { buildDailyHeatmap, buildMonthlyActivity, buildWeeklyActivity, computeStreaks, fastRecallRate } from '../aggregate';
import { localDateKey } from '../format/date';
import { formatDuration } from '../format/duration';
import { formatInt, formatPercent } from '../format/number';
import { stat, unavailableStat } from '../model';
import type { DailyActivity, SessionRecord } from '../ports';
import type { ActivityView, OverviewView } from '../view/types';
import { activityIn, activityRange, asOfLabel, percentOf } from './shared';
import type { ReportContext, ReportProvider } from './types';

const TREND_WEEKS = 12;

const days = (n: number): string => `${n} ${n === 1 ? 'day' : 'days'}`;

export function streaksOf(ctx: ReportContext, activity: readonly DailyActivity[]) {
  const active = activity.filter((a) => a.answers > 0).map((a) => a.date);
  return computeStreaks(active, localDateKey(ctx.asOf, ctx.tzOffsetMinutes), ctx.policy.streakGraceDays);
}

function activityView(ctx: ReportContext, activity: readonly DailyActivity[]): ActivityView {
  const { asOf, tzOffsetMinutes: tz, policy, granularity } = ctx;
  if (granularity === 'weekly') return buildWeeklyActivity(activity, asOf, TREND_WEEKS, tz);
  if (granularity === 'monthly') return buildMonthlyActivity(activity, asOf, policy.activityWindowMonths, tz);
  return buildDailyHeatmap(activity, asOf, policy.activityWindowMonths, tz);
}

function mostUsedMode(sessions: readonly SessionRecord[]): string | undefined {
  const byMode = new Map<string, number>();
  let all = 0;
  for (const s of sessions) {
    byMode.set(s.mode, (byMode.get(s.mode) ?? 0) + s.total);
    all += s.total;
  }
  const [top] = [...byMode].sort((a, b) => b[1] - a[1]);
  if (!top || all === 0) return undefined;
  const name = top[0].charAt(0).toUpperCase() + top[0].slice(1);
  return `${name} · ${formatPercent(percentOf(top[1], all), 0)}`;
}

function build(ctx: ReportContext): OverviewView {
  const { sources, labels, policy } = ctx;
  const profile = sources.profile.profile();
  const activity = activityIn(ctx);
  // Akurasi mengikuti quiz_answers saja (§7); grammar hanya menambah streak dan heatmap.
  const quiz = activity.filter((a) => a.track !== 'grammar');
  const answers = quiz.reduce((n, a) => n + a.answers, 0);
  const correct = quiz.reduce((n, a) => n + a.correct, 0);
  const count = sources.sessions?.count() ?? 0;
  const sessions = sources.sessions?.sessions({ limit: count, offset: 0 }) ?? [];
  const decks = sources.decks?.decks();
  const streak = streaksOf(ctx, activity);
  const listening = sources.listening?.summary();

  const optional = (id: string, value: string | undefined, reason: string) =>
    value === undefined ? unavailableStat(id, labels[id], reason) : stat(id, labels[id], value);

  const longest = sessions.length ? formatDuration(Math.max(...sessions.map((s) => s.activeSeconds))) : undefined;
  const range = activityRange(ctx.asOf, policy.activityWindowMonths, ctx.tzOffsetMinutes);
  const recall = fastRecallRate(sources.activity.answerSpeed?.(range) ?? [], policy.recallSeconds);

  return {
    kind: 'overview',
    profile: {
      name: profile.displayName,
      handle: profile.handle,
      subtitle: profile.level ? `JLPT ${profile.level} Learner` : 'Learner',
    },
    headline: [
      optional('totalCards', decks && formatInt(decks.reduce((n, d) => n + d.cards, 0)), 'no-deck-source'),
      optional('accuracy', answers ? formatPercent(percentOf(correct, answers)) : undefined, 'no-answers'),
      optional('longestSession', longest, 'no-sessions'),
      stat('currentStreak', labels.currentStreak, days(streak.current)),
      stat('longestStreak', labels.longestStreak, days(streak.longest)),
    ],
    activity: activityView(ctx, activity),
    trend: buildWeeklyActivity(activity, ctx.asOf, TREND_WEEKS, ctx.tzOffsetMinutes).values,
    insights: [
      optional('fastRecall', recall === undefined ? undefined : formatPercent(recall, 0), 'no-answers'),
      optional('mostUsedMode', mostUsedMode(sessions), 'no-sessions'),
      optional('decksExplored', decks && formatInt(decks.filter((d) => d.answers > 0).length), 'no-deck-source'),
      optional('cardsDue', sources.review && formatInt(sources.review.dueNow(ctx.asOf)), 'no-review-source'),
      optional('totalSessions', sources.sessions && formatInt(count), 'no-session-source'),
      // tanpa folder audio barisnya tidak ditampilkan sama sekali
      ...(listening?.total ? [stat('listeningHeard', labels.listeningHeard, `${listening.heard} / ${listening.total}`)] : []),
    ],
    topDecks: (decks ?? [])
      .filter((d) => d.answers > 0)
      .sort((a, b) => b.answers - a.answers)
      .slice(0, policy.topDecks)
      .map((d, i) => ({ rank: i + 1, label: d.label, cards: d.cards })),
    asOf: asOfLabel(ctx),
    empty: count === 0 && activity.every((a) => a.answers === 0),
  };
}

export const overviewProvider: ReportProvider = {
  id: 'overview',
  label: 'Overview',
  available: () => true,
  build,
  launch: (view) => (view.kind === 'overview' && view.empty ? { command: '/learn' } : null),
};
