/**
 * Utilitas teks Indonesia & Jepang yang dipakai lintas paket (core untuk kosakata, grammar untuk
 * penilaian kalimat). Tanpa dependensi runtime, aman dipakai di Node maupun browser.
 */

const WS = /[\s\u3000]+/g;
const NON_WORD = /[^\w\s]|_/g;

/** Rapikan spasi (termasuk spasi lebar Jepang U+3000) menjadi satu spasi. */
export function squash(text: string): string {
  return text.replace(WS, ' ').trim();
}

/** Bentuk kanonik teks Indonesia: huruf kecil, tanpa tanda baca, spasi rapi. */
export function canonId(text: string): string {
  const folded = text.normalize('NFKC').toLowerCase();
  return squash(folded.replace(NON_WORD, ' '));
}

/** Jarak Levenshtein — dipakai untuk toleransi typo. */
export function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length < b.length) [a, b] = [b, a];
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur.push(Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] !== b[j - 1] ? 1 : 0)));
    }
    prev = cur;
  }
  return prev[b.length];
}
