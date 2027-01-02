const DAY_MS = 86_400_000;

/** Selisih hari kalender lokal; 0 = hari ini, 1 = kemarin. */
export function daysAgo(iso: string, now = new Date()): number {
  const start = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  return Math.round((start(now) - start(new Date(iso))) / DAY_MS);
}

export interface DateLabels {
  /** locale BCP-47 untuk format tanggal dan jam, mis. 'id-ID' atau 'en-GB' */
  locale: string;
  today: (time: string) => string;
  yesterday: string;
}

/** "Hari ini, 08:10", "Kemarin", atau "25 Des" (tahun ikut bila bukan tahun ini). */
export function sessionDate(iso: string, labels: DateLabels, now = new Date()): string {
  const date = new Date(iso);
  const age = daysAgo(iso, now);
  if (age === 0) return labels.today(date.toLocaleTimeString(labels.locale, { hour: '2-digit', minute: '2-digit' }));
  if (age === 1) return labels.yesterday;
  const year = date.getFullYear() === now.getFullYear() ? undefined : 'numeric';
  return date.toLocaleDateString(labels.locale, { day: 'numeric', month: 'short', year });
}
