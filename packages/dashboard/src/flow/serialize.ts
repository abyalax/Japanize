/** Ringkasan untuk Home dan bentuk JSON untuk mode statis. */
import { isoWithOffset, localDateKey } from '../format/date';
import { formatPercent } from '../format/number';
import type { ReportId } from '../model';
import { streaksOf } from '../reports/overview';
import { activityIn, percentOf } from '../reports/shared';
import type { ReportContext } from '../reports/types';
import type { ReportView } from '../view/types';

export function summarize(ctx: ReportContext): { today: string; streak: string; due: string } {
  const activity = activityIn(ctx);
  const todayKey = localDateKey(ctx.asOf, ctx.tzOffsetMinutes);
  const today = activity.filter((a) => a.date === todayKey);
  const answers = today.reduce((n, a) => n + a.answers, 0);
  const correct = today.reduce((n, a) => n + a.correct, 0);
  const current = streaksOf(ctx, activity).current;
  return {
    today: answers ? `${answers} answers · ${formatPercent(percentOf(correct, answers), 0)}` : '0 answers',
    streak: `${current} ${current === 1 ? 'day' : 'days'}`,
    due: ctx.sources.review ? String(ctx.sources.review.dueNow(ctx.asOf)) : '-',
  };
}

export function serialize(ctx: ReportContext, id: ReportId, view: ReportView, launch?: string): Record<string, unknown> {
  const base = { report: id, asOf: isoWithOffset(ctx.asOf, ctx.tzOffsetMinutes) };
  const action = launch ? { launch } : {};
  if (view.kind === 'unavailable') return { ...base, status: 'unavailable', reason: view.reason };
  if (view.kind === 'review') {
    const { retention } = view;
    return {
      ...base,
      dueNow: view.dueNow,
      dueWithinWindow: view.dueWithinWindow,
      oldestOverdueDays: view.oldestOverdueDays,
      forecast: view.forecast.map(({ date, count }) => ({ date, count })),
      retention:
        retention.status === 'ok'
          ? { status: 'ok', value: retention.value }
          : { status: 'unavailable', reason: retention.reason },
      ...action,
    };
  }
  const { kind: _kind, asOf: _label, ...data } = view;
  return { ...base, ...data, ...action };
}
