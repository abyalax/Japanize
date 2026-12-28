/**
 * Kana -> romaji (Hepburn) untuk panduan baca di layar latihan. Murni.
 */
import { KANA_CHART } from './chart.js';

/** Kombinasi kata serapan yang tidak ada di tabel kana dasar. */
const LOAN: Record<string, string> = {
  ふぁ: 'fa',
  ふぃ: 'fi',
  ふぇ: 'fe',
  ふぉ: 'fo',
  てぃ: 'ti',
  でぃ: 'di',
  うぃ: 'wi',
  うぇ: 'we',
  しぇ: 'she',
  ちぇ: 'che',
  じぇ: 'je',
  ゔぁ: 'va',
  ゔ: 'vu',
  を: 'o',
};

const TABLE = new Map<string, string>([
  ...KANA_CHART.map((entry): [string, string] => [entry.kana, entry.romaji]),
  ...Object.entries(LOAN),
]);

/** Katakana -> hiragana, supaya satu tabel cukup untuk keduanya. */
const hiragana = (c: string): string => (c >= 'ァ' && c <= 'ヶ' ? String.fromCharCode(c.charCodeAt(0) - 0x60) : c);

/**
 * 'がっこう' -> 'gakkou', 'コーヒー' -> 'koohii'. Spasi, tanda baca, ～, dan huruf Latin diteruskan.
 * null bila ada kana/kanji yang tidak bisa dibaca, supaya UI tidak menampilkan romaji setengah jadi.
 */
export function toRomaji(text: string): string | null {
  const chars = [...text.normalize('NFKC')].map(hiragana);
  let out = '';
  let double = false;
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i] as string;
    if (c === 'っ') {
      double = true;
      continue;
    }
    if (c === 'ー') {
      out += /[aiueo]$/.exec(out)?.[0] ?? '';
      continue;
    }
    const pair = TABLE.get(c + (chars[i + 1] ?? ''));
    const sound = pair ?? TABLE.get(c);
    if (pair) i++;
    if (sound === undefined) {
      if (/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}々]/u.test(c) && c !== '・') return null;
      out += c;
    } else if (double) {
      out += (sound.startsWith('ch') ? 't' : sound[0]) + sound;
    } else {
      out += sound;
    }
    double = false;
  }
  return out;
}
