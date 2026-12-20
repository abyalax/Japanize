import { addDays, localDateKey } from '../format/date';
import type { ReviewForecastPoint } from '../ports';

export interface ForecastPoint {
  date: string;
  count: number;
  isToday: boolean;
}

/** Tanggal lokal jendela forecast, hari ini lebih dulu. */
export function forecastDates(now: Date, days: number, tzOffsetMinutes: number): string[] {
  const today = localDateKey(now, tzOffsetMinutes);
  return Array.from({ length: days }, (_, i) => addDays(today, i));
}

/**
 * Menyusun ulang hasil `ReviewSource.dueByDay` (yang mungkin sebagian atau tak berurut) ke jendela tanggal
 * lokal yang pasti, mengisi hari yang hilang dengan 0 — supaya tampilan selalu konsisten lintas adapter.
 */
export function buildForecast(
  points: readonly ReviewForecastPoint[],
  now: Date,
  days: number,
  tzOffsetMinutes: number,
): ForecastPoint[] {
  const dates = forecastDates(now, days, tzOffsetMinutes);
  const today = dates[0];
  const byDate = new Map(points.map((p) => [p.date, p.count]));
  return dates.map((date) => ({ date, count: byDate.get(date) ?? 0, isToday: date === today }));
}
