/**
 * Normalisasi & utilitas teks untuk pencocokan jawaban.
 * Port 1:1 dari kosakata/core/text.py.
 */

const WS = /[\s\u3000]+/g;
const NON_WORD = /[^\w\s]|_/g;
const PAREN = /[（(]\s*([^）)]*?)\s*[）)]/;

/** Rapikan spasi (termasuk spasi lebar Jepang U+3000) menjadi satu spasi. */
export function squash(text: string): string {
  return text.replace(WS, " ").trim();
}

/** Bentuk kanonik teks Indonesia: huruf kecil, tanpa tanda baca, spasi rapi. */
export function canonId(text: string): string {
  const folded = text.normalize("NFKC").toLowerCase();
  return squash(folded.replace(NON_WORD, " "));
}

function unique(items: Iterable<string>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    if (item && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

/** 'guru, dosen' -> ['guru, dosen', 'guru', 'dosen']: semua bentuk jawaban yang diterima. */
export function idVariants(raw: string): string[] {
  const full = squash(raw);
  const parts = raw.split(",").map((p) => squash(p));
  return unique([full, ...parts].filter((v) => canonId(v)));
}

/**
 * Bentuk jawaban Jepang yang diterima.
 * 'あの ひと （かた）' -> ['あの ひと', 'あの かた']   (bentuk sopan menggantikan kata terakhir)
 * 'だれ （どなた）'     -> ['だれ', 'どなた']
 */
export function jaVariants(raw: string): string[] {
  const clean = squash(raw);
  const match = PAREN.exec(clean);
  if (!match) return [clean];
  const alt = squash(match[1]);
  const base = squash(clean.replace(PAREN, " "));
  const words = base.split(" ");
  const replaced = alt ? [...words.slice(0, -1), alt].join(" ") : base;
  return unique([base, replaced]);
}

/** Jarak Levenshtein — dipakai untuk toleransi typo (Phase 2). */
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

/** Petunjuk: tampilkan `level` huruf pertama, sisanya '_' (Phase 2). */
export function mask(answer: string, level: number): string {
  const isAlnum = (ch: string) => /[\p{L}\p{N}]/u.test(ch);
  const letters = [...answer].filter(isAlnum).length;
  const reveal = Math.min(Math.max(level, 1), Math.max(letters - 1, 0));
  let seen = 0;
  const out: string[] = [];
  for (const ch of answer) {
    if (isAlnum(ch)) {
      out.push(seen < reveal ? ch : "_");
      seen += 1;
    } else {
      out.push(ch);
    }
  }
  return out.join(" ");
}
