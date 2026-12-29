const DAY_MS = 86_400_000;

/** Selisih hari kalender lokal; 0 = hari ini, 1 = kemarin. */
export function daysAgo(iso: string, now = new Date()): number {
  const start = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  return Math.round((start(now) - start(new Date(iso))) / DAY_MS);
}

/** "Today, 08:10", "Yesterday", "25 Dec" (tahun ikut bila bukan tahun ini). */
export function sessionDate(iso: string, now = new Date()): string {
  const date = new Date(iso);
  const age = daysAgo(iso, now);
  if (age === 0) return `Today, ${date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
  if (age === 1) return 'Yesterday';
  const year = date.getFullYear() === now.getFullYear() ? undefined : 'numeric';
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year });
}
