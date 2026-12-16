/**
 * TODO(Phase 4 — Immersive Experience: "SRS scheduling"):
 * Spaced-repetition scheduler (mis. varian SM-2) yang membaca/menulis
 * WordStat (lihat @japanize/shared) untuk menentukan kata mana yang "due"
 * untuk diulang. Dipakai bersama packages/database/repositories/statsRepository.
 *
 * Belum diimplementasi.
 */
import type { WordStat } from '@japanize/shared';

export function isDue(_stat: WordStat, _now: Date = new Date()): boolean {
  throw new Error('srs.isDue belum diimplementasi — lihat TODO Phase 4 di file ini.');
}
