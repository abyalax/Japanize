/**
 * Penjadwalan spaced-repetition (P3.5 SRS scheduling). Tanpa I/O: pemanggil yang membaca/menulis
 * WordStat dan SrsState lewat packages/database/repositories/statsRepository.
 *
 * Catatan persistensi: WordStat hanya punya `dueAt`. EF, interval, dan jumlah ulangan (SrsState)
 * belum disimpan di SQLite — itu butuh migrasi skema (kolom ease, interval_days, reps). Sampai
 * migrasi itu ada, `review` dimulai dari `initialState()` untuk kata yang belum punya riwayat.
 */
import type { Verdict, WordStat } from '@japanize/shared';
import { DAY_MS, type Quality, type SrsState, sm2Step } from './sm2.js';

export { DAY_MS, INITIAL_EASE, initialState, MIN_EASE, type Quality, type SrsState, sm2Step } from './sm2.js';

/**
 * Pemetaan verdict quiz ke kualitas SM-2.
 *  - correct           -> 4 (lulus mantap)
 *  - correct + hint    -> 3 (lulus, tapi ragu: dihitung lulus minimal)
 *  - close (typo kecil)-> 3
 *  - wrong             -> 1 (lapse)
 *  - skipped           -> 0 (lapse, paling lemah)
 */
export function qualityFor(verdict: Verdict, hints = 0): Quality {
  switch (verdict) {
    case 'correct':
      return hints > 0 ? 3 : 4;
    case 'close':
      return 3;
    case 'wrong':
      return 1;
    case 'skipped':
      return 0;
  }
}

export interface ReviewResult {
  state: SrsState;
  /** ISO timestamp kapan kata ini due lagi */
  dueAt: string;
}

/** Jadwalkan ulang satu kata setelah dijawab. `now` menjadi titik acuan interval. */
export function review(state: SrsState, verdict: Verdict, now: Date = new Date(), hints = 0): ReviewResult {
  const next = sm2Step(state, qualityFor(verdict, hints));
  return {
    state: next,
    dueAt: new Date(now.getTime() + next.intervalDays * DAY_MS).toISOString(),
  };
}

/** Kata yang belum pernah dijawab dan belum dijadwalkan (kandidat "baru", bukan "due"). */
export function isNew(stat: WordStat): boolean {
  return stat.seen === 0 && stat.dueAt === null;
}

/**
 * Apakah kata ini due pada `now`?
 *  - dueAt null + pernah dijawab -> due (data lama dari sebelum SRS; tampilkan ulang).
 *  - dueAt null + belum pernah dijawab -> tidak due (kata baru).
 *  - dueAt tidak bisa di-parse -> due (lebih aman menampilkan ulang daripada menyembunyikan kata).
 */
export function isDue(stat: WordStat, now: Date = new Date()): boolean {
  if (stat.dueAt === null) return stat.seen > 0;
  const due = Date.parse(stat.dueAt);
  return Number.isNaN(due) || due <= now.getTime();
}

/** Waktu due untuk pengurutan: null / tidak valid dianggap paling awal (paling terlambat). */
function dueTime(stat: WordStat): number {
  if (stat.dueAt === null) return Number.NEGATIVE_INFINITY;
  const t = Date.parse(stat.dueAt);
  return Number.isNaN(t) ? Number.NEGATIVE_INFINITY : t;
}

/** Kata yang due pada `now`, paling terlambat (paling lama lewat jadwal) di depan. */
export function dueStats(stats: readonly WordStat[], now: Date = new Date()): WordStat[] {
  return stats
    .filter((s) => isDue(s, now))
    .sort((a, b) => {
      const ta = dueTime(a);
      const tb = dueTime(b);
      return ta < tb ? -1 : ta > tb ? 1 : 0;
    });
}
