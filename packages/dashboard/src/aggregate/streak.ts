import { addDays, daysBetween } from '../format/date';

export interface StreakResult {
  current: number;
  longest: number;
}

/**
 * `activeDates`: tanggal lokal unik "YYYY-MM-DD" dengan >= 1 jawaban, urutan bebas.
 *
 * `current` dihitung mundur dari `today` (atau dari kemarin bila hari ini belum ada jawaban — §7: "current
 * dihitung mundur dari hari ini atau kemarin"), dan masih menoleransi hingga `graceDays` hari bolong
 * berturut-turut sebelum dianggap putus. `longest` adalah rentang terpanjang di seluruh `activeDates`
 * dengan toleransi yang sama.
 */
export function computeStreaks(activeDates: readonly string[], today: string, graceDays = 0): StreakResult {
  const dates = new Set(activeDates);
  if (dates.size === 0) return { current: 0, longest: 0 };
  const sorted = [...dates].sort((a, b) => a.localeCompare(b));

  let longest = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    const missedBetween = daysBetween(sorted[i - 1], sorted[i]) - 1;
    run = missedBetween <= graceDays ? run + 1 : 1;
    if (run > longest) longest = run;
  }

  // Mulai dari hari ini bila sudah ada jawaban; kalau belum, hari ini "gratis" (belum berakhir) dan
  // penghitungan mulai dari kemarin — baik keduanya memakai toleransi `graceDays` yang sama saat berjalan mundur.
  let current = 0;
  let cursor = dates.has(today) ? today : addDays(today, -1);
  let missesInRow = 0;
  const earliest = sorted[0];
  while (daysBetween(earliest, cursor) >= 0) {
    if (dates.has(cursor)) {
      current += 1;
      missesInRow = 0;
    } else {
      missesInRow += 1;
      if (missesInRow > graceDays) break;
    }
    cursor = addDays(cursor, -1);
  }
  return { current, longest };
}
