/**
 * Normalisasi kalimat untuk pencocokan jawaban grammar.
 *
 * `canonSentence` sengaja minimal (NFKC + buang spasi/tanda baca). Pelipatan
 * hiragana/katakana dan konversi romaji -> kana adalah milik P1.2 (`kana.canonJa`);
 * fungsi di sini menerima `canon` opsional supaya engine tinggal memakainya
 * begitu P1.2 selesai, tanpa mengubah logika grammar.
 */

export type Canon = (text: string) => string;

// spasi (termasuk U+3000), tanda baca Jepang/Latin, dan tilde placeholder
const STRIP = /[\s\u3000。、，．,.!！?？「」『』（）()〜～~・:：;；"'“”‘’]/g;

export function canonSentence(text: string): string {
  return text.normalize('NFKC').replace(STRIP, '');
}

/**
 * Toleransi typo (jumlah karakter berbeda yang masih dianggap "hampir benar").
 * Kana jauh lebih "padat" daripada huruf Latin: selisih 2 karakter sering berarti kata lain
 * (みず vs パン), jadi toleransi untuk Jepang sengaja lebih ketat.
 */
export function typoTolerance(length: number, script: 'latin' | 'ja' = 'latin'): number {
  if (script === 'ja') return length >= 20 ? 2 : length >= 7 ? 1 : 0;
  if (length >= 20) return 3;
  if (length >= 10) return 2;
  if (length >= 5) return 1;
  return 0;
}

export function unique<T>(items: Iterable<T>): T[] {
  return [...new Set(items)];
}
