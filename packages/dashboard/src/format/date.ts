export const DEFAULT_MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
export const DEFAULT_WEEKDAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;

const DAY_MS = 86_400_000;

/**
 * "YYYY-MM-DD" lokal untuk `date`, digeser oleh `tzOffsetMinutes` (konvensi `Date.getTimezoneOffset()`,
 * WIB = -420 — sama dengan `weeklySummary` di @japanize/core/analytics, supaya pengelompokan hari
 * konsisten di seluruh aplikasi meski paket ini tidak mengimpornya).
 */
export function localDateKey(date: Date, tzOffsetMinutes: number): string {
  return new Date(date.getTime() - tzOffsetMinutes * 60_000).toISOString().slice(0, 10);
}

/** Midnight UTC dari sebuah date-key lokal — dipakai sebagai sumbu waktu yang stabil terlepas dari tz host. */
export function localDate(dateKey: string): Date {
  return new Date(`${dateKey}T00:00:00Z`);
}

export function addDays(dateKey: string, days: number): string {
  return new Date(localDate(dateKey).getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

export function daysBetween(fromKey: string, toKey: string): number {
  return Math.round((localDate(toKey).getTime() - localDate(fromKey).getTime()) / DAY_MS);
}

/** 0 = Minggu .. 6 = Sabtu. */
export function weekdayOf(dateKey: string): number {
  return localDate(dateKey).getUTCDay();
}

/** 0-based (0 = Januari). */
export function monthOf(dateKey: string): number {
  return Number(dateKey.slice(5, 7)) - 1;
}

/** Bulan absolut (tahun*12 + bulan), supaya jendela N-bulan mudah dihitung lintas pergantian tahun. */
export function absoluteMonth(dateKey: string): number {
  return Number(dateKey.slice(0, 4)) * 12 + monthOf(dateKey);
}

/** `date` mundur `months` bulan kalender (dipakai untuk batas awal jendela aktivitas). */
export function monthsAgo(date: Date, months: number): Date {
  const d = new Date(date.getTime());
  d.setUTCMonth(d.getUTCMonth() - months);
  return d;
}

/** "Dec 17, 2026" — nama bulan dari `monthLabels` supaya tetap bisa diterjemahkan. */
export function formatAsOf(date: Date, tzOffsetMinutes: number, monthLabels: readonly string[] = DEFAULT_MONTH_LABELS): string {
  const key = localDateKey(date, tzOffsetMinutes);
  const [year, month, day] = key.split('-');
  return `${monthLabels[Number(month) - 1]} ${Number(day)}, ${year}`;
}

/**
 * Nomor minggu ISO-8601 (Senin=awal minggu, minggu 1 = minggu yang memuat Kamis pertama tahun itu).
 * Dipakai untuk label granularity `weekly` (§5.4: "W37 ... W48").
 */
export function isoWeek(dateKey: string): { year: number; week: number } {
  const d = localDate(dateKey);
  const dayMon0 = (d.getUTCDay() + 6) % 7; // Senin=0 .. Minggu=6
  d.setUTCDate(d.getUTCDate() - dayMon0 + 3); // geser ke Kamis minggu yang sama
  const firstThursday = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  const firstDayMon0 = (firstThursday.getUTCDay() + 6) % 7;
  firstThursday.setUTCDate(firstThursday.getUTCDate() - firstDayMon0 + 3);
  const week = 1 + Math.round((d.getTime() - firstThursday.getTime()) / (7 * DAY_MS));
  return { year: d.getUTCFullYear(), week };
}

/** "2026-12-17T20:41:00+07:00" untuk keluaran mesin (`toJSON`). */
export function isoWithOffset(date: Date, tzOffsetMinutes: number): string {
  const local = new Date(date.getTime() - tzOffsetMinutes * 60_000).toISOString().slice(0, 19);
  const sign = tzOffsetMinutes > 0 ? '-' : '+';
  const abs = Math.abs(tzOffsetMinutes);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${local}${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
}
