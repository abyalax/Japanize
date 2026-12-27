import { canonId, DataError, kana, squash } from '@japanize/core';
import { CardError, ImportError } from '@japanize/database';
import type { Card } from '@japanize/shared';
import { UsageError } from '../shared/lib/quiz';

/** Parse a positive lesson/index integer. */
export function parseLessonNumber(token: string | undefined): number {
  if (!(token && /^\d+$/.test(token)) || Number(token) < 1) {
    throw new UsageError('Nomor pelajaran harus angka bulat ≥ 1.');
  }
  return Number(token);
}

/** "せんせい | guru, dosen" -> { ja, idn }. Romaji Jepang dikonversi ke kana. */
export function parseWordPair(parts: string[], usage: string): { ja: string; idn: string; converted: boolean } {
  const text = parts.join(' ');
  const sep = text.indexOf('|');
  if (sep < 0) throw new UsageError(`Pisahkan teks Jepang dan Indonesia dengan '|'. Pemakaian: ${usage}`);
  const rawJa = squash(text.slice(0, sep));
  const idn = squash(text.slice(sep + 1));
  const converted = rawJa !== '' && kana.isAscii(rawJa);
  const ja = converted ? kana.romajiToKana(rawJa) : rawJa;
  if (kana.canonJa(ja) === '') throw new UsageError('Teks Jepang tidak boleh kosong.');
  if (canonId(idn) === '') throw new UsageError('Teks Indonesia tidak boleh kosong.');
  return { ja, idn, converted };
}

export const describe = (card: Card): string => `pelajaran ${card.lesson} no.${card.index} — ${card.ja} = ${card.idn}`;

/** Samakan jenis galat repository menjadi UsageError. */
export function wrap<T>(fn: () => T): T {
  try {
    return fn();
  } catch (err) {
    if (err instanceof CardError || err instanceof DataError || err instanceof ImportError) {
      throw new UsageError(err.message);
    }
    throw err;
  }
}
