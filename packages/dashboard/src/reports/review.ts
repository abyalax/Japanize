import { buildForecast } from '../aggregate';
import { formatPercent } from '../format/number';
import { stat, unavailableStat } from '../model';
import type { ReviewView } from '../view/types';
import { asOfLabel } from './shared';
import type { ReportContext, ReportProvider } from './types';

function build(ctx: ReportContext): ReviewView {
  const source = ctx.sources.review;
  const { asOf, policy, tzOffsetMinutes, labels } = ctx;
  const forecast = buildForecast(source?.dueByDay(asOf, policy.forecastDays) ?? [], asOf, policy.forecastDays, tzOffsetMinutes);
  const retention = source?.retentionRate?.();
  return {
    kind: 'review',
    dueNow: source?.dueNow(asOf) ?? 0,
    dueWithinWindow: forecast.reduce((n, p) => n + p.count, 0),
    oldestOverdueDays: source?.oldestOverdueDays(asOf),
    forecast,
    retention:
      retention === undefined
        ? unavailableStat('retentionRate', labels.retentionRate, 'retention-not-tracked')
        : stat('retentionRate', labels.retentionRate, formatPercent(retention, 0)),
    asOf: asOfLabel(ctx),
  };
}

export const reviewProvider: ReportProvider = {
  id: 'review',
  label: 'Review',
  available: (s) => s.review !== undefined,
  build,
  launch: (view) => (view.kind === 'review' && view.dueNow > 0 ? { command: '/due' } : null),
};
