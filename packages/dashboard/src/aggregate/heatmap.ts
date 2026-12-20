import {
  absoluteMonth,
  addDays,
  DEFAULT_MONTH_LABELS,
  DEFAULT_WEEKDAY_LABELS,
  isoWeek,
  localDateKey,
  weekdayOf,
} from '../format/date';

interface ActivityPoint {
  date: string;
  answers: number;
}

/** Jumlah jawaban per tanggal lokal, digabung lintas `track` (vocabulary + grammar, bila ada). */
export function sumAnswersByDate(activity: readonly ActivityPoint[]): Map<string, number> {
  const byDate = new Map<string, number>();
  for (const a of activity) byDate.set(a.date, (byDate.get(a.date) ?? 0) + a.answers);
  return byDate;
}

export interface DailyHeatmap {
  granularity: 'daily';
  rows: string[];
  cols: string[];
  /** levels[weekday][month], 0 (tanpa aktivitas) .. 3 (kuartil teraktif) — lihat DECISIONS.md. */
  levels: number[][];
}

function percentile(sortedAsc: readonly number[], p: number): number {
  if (sortedAsc.length === 0) return 0;
  const idx = Math.min(sortedAsc.length - 1, Math.floor(p * sortedAsc.length));
  return sortedAsc[idx];
}

/**
 * Grid hari-dalam-minggu x bulan untuk `months` bulan terakhir (termasuk bulan `now`). Level dihitung
 * relatif terhadap sel yang punya aktivitas (tercile: 0 = kosong, 1-3 = makin aktif) — lihat §5.1 dan
 * DECISIONS.md untuk detail interpretasi "kuartil hari aktif".
 */
export function buildDailyHeatmap(
  activity: readonly ActivityPoint[],
  now: Date,
  months: number,
  tzOffsetMinutes: number,
  weekdayLabels: readonly string[] = DEFAULT_WEEKDAY_LABELS,
  monthLabels: readonly string[] = DEFAULT_MONTH_LABELS,
): DailyHeatmap {
  const endKey = localDateKey(now, tzOffsetMinutes);
  const endAbsMonth = absoluteMonth(endKey);

  const cols: string[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const idx = endAbsMonth - i;
    cols.push(monthLabels[((idx % 12) + 12) % 12]);
  }
  const colOf = (absMonth: number): number | undefined => {
    const i = endAbsMonth - absMonth;
    return i >= 0 && i < months ? months - 1 - i : undefined;
  };

  const sums = weekdayLabels.map(() => new Array(months).fill(0));
  for (const [date, answers] of sumAnswersByDate(activity)) {
    if (answers <= 0) continue;
    const col = colOf(absoluteMonth(date));
    if (col === undefined) continue;
    sums[weekdayOf(date)][col] += answers;
  }

  const nonZero = sums
    .flat()
    .filter((v) => v > 0)
    .sort((a, b) => a - b);
  const cutLow = percentile(nonZero, 1 / 3);
  const cutHigh = percentile(nonZero, 2 / 3);
  const levelOf = (v: number): number => (v <= 0 ? 0 : v >= cutHigh ? 3 : v >= cutLow ? 2 : 1);

  return { granularity: 'daily', rows: [...weekdayLabels], cols, levels: sums.map((row) => row.map(levelOf)) };
}

export interface BucketedActivity {
  granularity: 'weekly' | 'monthly';
  labels: string[];
  values: number[];
}

/** `weeks` bucket 7-harian terakhir, label nomor minggu ISO (§5.4: "W37 ... W48"). */
export function buildWeeklyActivity(
  activity: readonly ActivityPoint[],
  now: Date,
  weeks: number,
  tzOffsetMinutes: number,
): BucketedActivity {
  const endKey = localDateKey(now, tzOffsetMinutes);
  const perDate = sumAnswersByDate(activity);
  const labels: string[] = [];
  const values: number[] = [];
  for (let w = weeks - 1; w >= 0; w--) {
    const bucketEnd = addDays(endKey, -(w * 7));
    let sum = 0;
    for (let d = 0; d < 7; d++) sum += perDate.get(addDays(endKey, -(w * 7 + d))) ?? 0;
    labels.push(`W${isoWeek(bucketEnd).week}`);
    values.push(sum);
  }
  return { granularity: 'weekly', labels, values };
}

/** `months` bulan terakhir, total jawaban per bulan (tanpa pecahan hari-dalam-minggu). */
export function buildMonthlyActivity(
  activity: readonly ActivityPoint[],
  now: Date,
  months: number,
  tzOffsetMinutes: number,
  monthLabels: readonly string[] = DEFAULT_MONTH_LABELS,
): BucketedActivity {
  const endKey = localDateKey(now, tzOffsetMinutes);
  const endAbsMonth = absoluteMonth(endKey);
  const labels: string[] = [];
  const values = new Array(months).fill(0);
  for (let i = months - 1; i >= 0; i--) {
    const idx = endAbsMonth - i;
    labels.push(monthLabels[((idx % 12) + 12) % 12]);
  }
  for (const [date, answers] of sumAnswersByDate(activity)) {
    const i = endAbsMonth - absoluteMonth(date);
    if (i >= 0 && i < months) values[months - 1 - i] += answers;
  }
  return { granularity: 'monthly', labels, values };
}
