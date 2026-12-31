import { addDays, formatAsOf, localDateKey } from '../format/date';
import { formatDuration } from '../format/duration';
import type { DateRange } from '../model';
import type { DailyActivity, SessionRecord } from '../ports';
import type { HistoryRow } from '../view/types';
import type { ReportContext } from './types';

export const asOfLabel = (ctx: ReportContext): string => formatAsOf(ctx.asOf, ctx.tzOffsetMinutes);

/** 0..100; 0 bila penyebutnya nol (renderer menampilkan "-" berdasarkan penyebut). */
export const percentOf = (part: number, whole: number): number => (whole > 0 ? (part / whole) * 100 : 0);

/** Jendela aktivitas: dari tanggal 1 pada bulan ke-(N-1) sebelum bulan ini sampai hari ini. */
export function activityRange(asOf: Date, months: number, tzOffsetMinutes: number): DateRange {
  const to = localDateKey(asOf, tzOffsetMinutes);
  let from = `${to.slice(0, 7)}-01`;
  for (let i = 1; i < months; i++) from = `${addDays(from, -1).slice(0, 7)}-01`;
  return { from, to };
}

/** Aktivitas di dalam jendela; tanggal di masa depan atau di luar jendela diabaikan (§8). */
export function activityIn(ctx: ReportContext): DailyActivity[] {
  const range = activityRange(ctx.asOf, ctx.policy.activityWindowMonths, ctx.tzOffsetMinutes);
  return ctx.sources.activity.activity(range).filter((a) => a.date >= range.from && a.date <= range.to);
}

export function historyRow(ctx: ReportContext, s: SessionRecord): HistoryRow {
  const started = Date.parse(s.startedAt);
  let date = '-';
  if (!Number.isNaN(started)) {
    const local = new Date(started - ctx.tzOffsetMinutes * 60_000).toISOString();
    date = `${formatAsOf(new Date(started), ctx.tzOffsetMinutes).split(',')[0]} ${local.slice(11, 16)}`;
  }
  return {
    id: s.id,
    date,
    deckLabel: s.deckLabel,
    mode: s.mode,
    correct: s.correct,
    total: s.total,
    accuracy: percentOf(s.correct, s.total),
    time: formatDuration(s.activeSeconds),
  };
}
