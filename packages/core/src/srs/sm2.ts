/**
 * Inti algoritma SM-2 sederhana (P3.5.1). Murni: tanpa I/O dan tanpa jam global.
 *
 * Rujukan: SuperMemo 2 (Wozniak, 1990). Aturan yang dipakai:
 *   - EF (easiness factor) awal 2.5, tidak pernah turun di bawah 1.3.
 *   - EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)), untuk setiap ulangan.
 *   - q < 3 (lapse): ulangan berturut-turut direset ke 0, interval kembali 1 hari.
 *   - q >= 3 (lulus): interval 1 hari, lalu 6 hari, lalu round(interval_sebelumnya * EF').
 */

export const DAY_MS = 24 * 60 * 60 * 1000;
export const INITIAL_EASE = 2.5;
export const MIN_EASE = 1.3;

/** Kualitas jawaban SM-2: 0 = blank total, 5 = sempurna. */
export type Quality = 0 | 1 | 2 | 3 | 4 | 5;

/** Keadaan penjadwalan satu kata. Tidak tersimpan di WordStat (lihat catatan di srs/index.ts). */
export interface SrsState {
  /** easiness factor (EF) */
  ease: number;
  /** interval terakhir dalam hari */
  intervalDays: number;
  /** jumlah ulangan lulus berturut-turut (direset saat lapse) */
  reps: number;
}

/** Keadaan awal kata yang belum pernah dijadwalkan. */
export function initialState(): SrsState {
  return { ease: INITIAL_EASE, intervalDays: 0, reps: 0 };
}

/** Satu langkah SM-2: hitung keadaan baru setelah ulangan dengan kualitas `quality`. */
export function sm2Step(state: SrsState, quality: Quality): SrsState {
  const penalty = 5 - quality;
  const ease = Math.max(MIN_EASE, state.ease + (0.1 - penalty * (0.08 + penalty * 0.02)));

  if (quality < 3) return { ease, intervalDays: 1, reps: 0 };

  const reps = state.reps + 1;
  let intervalDays: number;
  if (reps === 1) intervalDays = 1;
  else if (reps === 2) intervalDays = 6;
  else intervalDays = Math.max(1, Math.round(state.intervalDays * ease));

  return { ease, intervalDays, reps };
}
