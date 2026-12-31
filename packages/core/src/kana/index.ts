/**
 * Romaji -> hiragana dan normalisasi kana, agar jawaban Jepang bisa diketik dengan romaji.
 * Port dari kosakata/core/kana.py (P1.2 Kana recognition).
 */

const ROMAJI = new Map<string, string>();

function buildTable(): void {
  const rows: Record<string, string> = {
    '': 'あいうえお',
    k: 'かきくけこ',
    s: 'さしすせそ',
    t: 'たちつてと',
    n: 'なにぬねの',
    h: 'はひふへほ',
    m: 'まみむめも',
    r: 'らりるれろ',
    g: 'がぎぐげご',
    z: 'ざじずぜぞ',
    d: 'だぢづでど',
    b: 'ばびぶべぼ',
    p: 'ぱぴぷぺぽ',
  };
  for (const [cons, kana] of Object.entries(rows)) {
    for (const [i, vowel] of [...'aiueo'].entries()) {
      ROMAJI.set(cons + vowel, kana[i]);
    }
  }
  for (const [k, v] of Object.entries({ ya: 'や', yu: 'ゆ', yo: 'よ', wa: 'わ', wo: 'を' })) {
    ROMAJI.set(k, v);
  }
  for (const [k, v] of Object.entries({ shi: 'し', chi: 'ち', tsu: 'つ', fu: 'ふ', ji: 'じ' })) {
    ROMAJI.set(k, v);
  }

  const small: Record<string, string> = { a: 'ゃ', u: 'ゅ', o: 'ょ' };
  const youon: Record<string, string> = {
    k: 'き',
    s: 'し',
    t: 'ち',
    n: 'に',
    h: 'ひ',
    m: 'み',
    r: 'り',
    g: 'ぎ',
    z: 'じ',
    d: 'ぢ',
    b: 'び',
    p: 'ぴ',
  };
  for (const [cons, ch] of Object.entries(youon)) {
    for (const [v, s] of Object.entries(small)) ROMAJI.set(`${cons}y${v}`, ch + s);
  }
  const prefixes: Record<string, string> = { sh: 'し', ch: 'ち', j: 'じ', jy: 'じ', cy: 'ち' };
  for (const [pref, ch] of Object.entries(prefixes)) {
    for (const [v, s] of Object.entries(small)) ROMAJI.set(pref + v, ch + s);
  }
  const extra: Record<string, string> = {
    she: 'しぇ',
    che: 'ちぇ',
    je: 'じぇ',
    fa: 'ふぁ',
    fi: 'ふぃ',
    fe: 'ふぇ',
    fo: 'ふぉ',
    thi: 'てぃ',
    dhi: 'でぃ',
    wi: 'うぃ',
    we: 'うぇ',
    va: 'ゔぁ',
    vu: 'ゔ',
    xtu: 'っ',
    ltu: 'っ',
    xtsu: 'っ',
    ltsu: 'っ',
  };
  for (const [k, v] of Object.entries(extra)) ROMAJI.set(k, v);
}

buildTable();

const MACRON: Record<string, string> = { ā: 'aa', ī: 'ii', ū: 'uu', ē: 'ee', ō: 'ou' };
const VOWELS = 'aiueo';

/** Vokal (a/i/u/e/o dalam hiragana) yang dipanjangkan oleh "ー" setelah tiap kana. */
const VOWEL_OF = new Map<string, string>();
for (const [vowel, chars] of Object.entries({
  あ: 'ぁあかがさざただなはばぱまゃやらゎわ',
  い: 'ぃいきぎしじちぢにひびぴみり',
  う: 'ぅうくぐすずつづぬふぶぷむゅゆるゔ',
  え: 'ぇえけげせぜてでねへべぺめれ',
  お: 'ぉおこごそぞとどのほぼぽもょよろを',
})) {
  for (const c of chars) VOWEL_OF.set(c, vowel);
}

const STRIP = /[\s~〜～・、。，．,.!?！？「」『』()（）[\]［］-]/g;

/** Karakter yang tidak tampak di layar (zero-width, kontrol) tetapi sering ikut dari IME atau salin-tempel. */
const INVISIBLE = /(?!\s)[\p{Cc}\p{Default_Ignorable_Code_Point}]/gu;

const isAlpha = (c: string): boolean => /\p{L}/u.test(c);

/** true bila semua karakter ASCII (padanan str.isascii() di Python; string kosong = true). */
export function isAscii(text: string): boolean {
  // legitimate ASCII check
  return /^[\x00-\x7f]*$/.test(text);
}

function convert(seg: string): string {
  const out: string[] = [];
  let i = 0;
  const n = seg.length;
  while (i < n) {
    const c = seg[i];
    if (c === 'n') {
      const nxt = seg.slice(i + 1, i + 2);
      if (nxt === "'") {
        out.push('ん');
        i += 2;
        continue;
      }
      if (nxt === 'n') {
        const after = seg.slice(i + 2, i + 3);
        out.push('ん');
        i += after && 'aiueoy'.includes(after) ? 1 : 2;
        continue;
      }
      if (!(nxt && 'aiueoy'.includes(nxt))) {
        out.push('ん');
        i += 1;
        continue;
      }
    } else if (
      isAlpha(c) &&
      !VOWELS.includes(c) &&
      i + 1 < n &&
      (seg[i + 1] === c || (c === 't' && seg.slice(i + 1, i + 3) === 'ch'))
    ) {
      out.push('っ'); // konsonan rangkap (kk, tt, ss, ...) dan "tch"
      i += 1;
      continue;
    }

    let matched = false;
    for (const size of [3, 2, 1]) {
      const tok = seg.slice(i, i + size);
      const kana = tok.length === size ? ROMAJI.get(tok) : undefined;
      if (kana !== undefined) {
        out.push(kana);
        i += size;
        matched = true;
        break;
      }
    }
    if (!matched) {
      out.push(c === '-' ? 'ー' : c);
      i += 1;
    }
  }
  return out.join('');
}

/** 'kenkyuusha' -> 'けんきゅうしゃ'. Spasi dianggap batas kata. */
export function romajiToKana(text: string): string {
  const t = [...text.toLowerCase()].map((ch) => MACRON[ch] ?? ch).join('');
  return t.split(/\s+/).filter(Boolean).map(convert).join(' ');
}

/** Katakana -> hiragana (ァ..ヶ digeser 0x60); karakter lain tidak diubah. */
export function toHiragana(text: string): string {
  return [...text]
    .map((c) => {
      if (c >= 'ァ' && c <= 'ヶ') {
        const codePoint = c.codePointAt(0);
        if (codePoint === undefined) return c;
        return String.fromCodePoint(codePoint - 0x60);
      }
      return c;
    })
    .join('');
}

function expandLongVowels(text: string): string {
  const out: string[] = [];
  for (const c of text) {
    const prev = out[out.length - 1];
    const vowel = c === 'ー' && prev !== undefined ? VOWEL_OF.get(prev) : undefined;
    out.push(vowel ?? c);
  }
  return out.join('');
}

/**
 * Bentuk kanonik jawaban Jepang: hiragana polos tanpa spasi/tanda baca/placeholder ～.
 *
 * Dengan `romaji: true`, teks ASCII dianggap romaji dan dikonversi ke kana dulu.
 */
export function canonJa(text: string, opts: { romaji?: boolean } = {}): string {
  // dibuang paling awal: satu karakter tak terlihat membuat romaji tidak lagi dianggap ASCII
  let t = text.replace(INVISIBLE, '').trim();
  if (opts.romaji && t && isAscii(t)) t = romajiToKana(t);
  t = t.normalize('NFKC').replace(STRIP, '');
  return expandLongVowels(toHiragana(t));
}
export * from './chart.js';
export * from './romaji.js';

export interface DiffPart {
  text: string;
  /** true bila huruf-huruf ini tidak punya pasangan di teks pembanding */
  differs: boolean;
}

export interface JaDiff {
  given: DiffPart[];
  expected: DiffPart[];
}

interface Letter {
  text: string;
  /** bentuk yang dibandingkan; kosong = diabaikan (spasi, tanda baca) */
  key: string;
}

/** Pecah teks per karakter, dengan kunci banding mengikuti aturan canonJa. */
function toLetters(text: string): Letter[] {
  const letters = Array.from(text, (c) => ({ text: c, key: canonJa(c) === '' ? '' : c }));
  // dilipat sekaligus, bukan per karakter, supaya "ー" ikut vokal huruf sebelumnya
  const keys = Array.from(canonJa(letters.map((l) => l.key).join('')));
  let next = 0;
  for (const letter of letters) if (letter.key !== '') letter.key = keys[next++] ?? letter.key;
  return letters;
}

function toParts(letters: readonly Letter[], matched: ReadonlySet<Letter>): DiffPart[] {
  const parts: DiffPart[] = [];
  for (const letter of letters) {
    const differs = letter.key !== '' && !matched.has(letter);
    const last = parts.at(-1);
    if (last?.differs === differs) last.text += letter.text;
    else parts.push({ text: letter.text, differs });
  }
  return parts;
}

/**
 * Huruf mana yang berbeda antara jawaban dan kunci (longest common subsequence). Jawaban romaji ditampilkan
 * sebagai kana. `null` bila tidak ada bedanya, atau terlalu berbeda sehingga sorotan per huruf tidak membantu.
 */
export function diffJa(given: string, expected: string): JaDiff | null {
  let typed = given.replace(INVISIBLE, '').trim();
  if (typed && isAscii(typed)) typed = romajiToKana(typed);
  const a = toLetters(typed.normalize('NFKC'));
  const b = toLetters(expected);
  const x = a.filter((l) => l.key !== '');
  const y = b.filter((l) => l.key !== '');

  // lengths[i][j] = panjang LCS dari x[i..] dan y[j..]
  const lengths = Array.from({ length: x.length + 1 }, () => new Array<number>(y.length + 1).fill(0));
  for (let i = x.length - 1; i >= 0; i--) {
    for (let j = y.length - 1; j >= 0; j--) {
      lengths[i][j] = x[i].key === y[j].key ? lengths[i + 1][j + 1] + 1 : Math.max(lengths[i + 1][j], lengths[i][j + 1]);
    }
  }
  const common = lengths[0][0];
  const longest = Math.max(x.length, y.length);
  if (common === longest || common * 2 < longest) return null;

  const matched = new Set<Letter>();
  for (let i = 0, j = 0; i < x.length && j < y.length; ) {
    if (x[i].key === y[j].key) {
      matched.add(x[i++]);
      matched.add(y[j++]);
    } else if (lengths[i + 1][j] >= lengths[i][j + 1]) i++;
    else j++;
  }
  return { given: toParts(a, matched), expected: toParts(b, matched) };
}
