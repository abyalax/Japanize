/**
 * Kana chart: hiragana and katakana with romaji, grouped by seion, dakuon,
 * handakuon and youon. Katakana is derived from hiragana by a codepoint shift
 * (U+0060), which holds for every kana in these groups.
 */

export type KanaScript = 'hiragana' | 'katakana';
export type KanaGroup = 'seion' | 'dakuon' | 'handakuon' | 'youon';

export interface KanaEntry {
  readonly kana: string;
  readonly romaji: string;
  readonly script: KanaScript;
  readonly group: KanaGroup;
}

/** Hiragana -> romaji pairs as [kana, romaji], grouped by kana group. */
const HIRAGANA: Record<KanaGroup, [string, string][]> = {
  seion: [
    ['あ', 'a'],
    ['い', 'i'],
    ['う', 'u'],
    ['え', 'e'],
    ['お', 'o'],
    ['か', 'ka'],
    ['き', 'ki'],
    ['く', 'ku'],
    ['け', 'ke'],
    ['こ', 'ko'],
    ['さ', 'sa'],
    ['し', 'shi'],
    ['す', 'su'],
    ['せ', 'se'],
    ['そ', 'so'],
    ['た', 'ta'],
    ['ち', 'chi'],
    ['つ', 'tsu'],
    ['て', 'te'],
    ['と', 'to'],
    ['な', 'na'],
    ['に', 'ni'],
    ['ぬ', 'nu'],
    ['ね', 'ne'],
    ['の', 'no'],
    ['は', 'ha'],
    ['ひ', 'hi'],
    ['ふ', 'fu'],
    ['へ', 'he'],
    ['ほ', 'ho'],
    ['ま', 'ma'],
    ['み', 'mi'],
    ['む', 'mu'],
    ['め', 'me'],
    ['も', 'mo'],
    ['や', 'ya'],
    ['ゆ', 'yu'],
    ['よ', 'yo'],
    ['ら', 'ra'],
    ['り', 'ri'],
    ['る', 'ru'],
    ['れ', 're'],
    ['ろ', 'ro'],
    ['わ', 'wa'],
    ['を', 'wo'],
    ['ん', 'n'],
  ],
  dakuon: [
    ['が', 'ga'],
    ['ぎ', 'gi'],
    ['ぐ', 'gu'],
    ['げ', 'ge'],
    ['ご', 'go'],
    ['ざ', 'za'],
    ['じ', 'ji'],
    ['ず', 'zu'],
    ['ぜ', 'ze'],
    ['ぞ', 'zo'],
    ['だ', 'da'],
    ['ぢ', 'ji'],
    ['づ', 'zu'],
    ['で', 'de'],
    ['ど', 'do'],
    ['ば', 'ba'],
    ['び', 'bi'],
    ['ぶ', 'bu'],
    ['べ', 'be'],
    ['ぼ', 'bo'],
  ],
  handakuon: [
    ['ぱ', 'pa'],
    ['ぴ', 'pi'],
    ['ぷ', 'pu'],
    ['ぺ', 'pe'],
    ['ぽ', 'po'],
  ],
  youon: [
    ['きゃ', 'kya'],
    ['きゅ', 'kyu'],
    ['きょ', 'kyo'],
    ['しゃ', 'sha'],
    ['しゅ', 'shu'],
    ['しょ', 'sho'],
    ['ちゃ', 'cha'],
    ['ちゅ', 'chu'],
    ['ちょ', 'cho'],
    ['にゃ', 'nya'],
    ['にゅ', 'nyu'],
    ['にょ', 'nyo'],
    ['ひゃ', 'hya'],
    ['ひゅ', 'hyu'],
    ['ひょ', 'hyo'],
    ['みゃ', 'mya'],
    ['みゅ', 'myu'],
    ['みょ', 'myo'],
    ['りゃ', 'rya'],
    ['りゅ', 'ryu'],
    ['りょ', 'ryo'],
    ['ぎゃ', 'gya'],
    ['ぎゅ', 'gyu'],
    ['ぎょ', 'gyo'],
    ['じゃ', 'ja'],
    ['じゅ', 'ju'],
    ['じょ', 'jo'],
    ['びゃ', 'bya'],
    ['びゅ', 'byu'],
    ['びょ', 'byo'],
    ['ぴゃ', 'pya'],
    ['ぴゅ', 'pyu'],
    ['ぴょ', 'pyo'],
  ],
};

/** Shift a hiragana character to its katakana counterpart (U+3041..U+3096 -> U+30A1..U+30F6). */
function toKatakana(hiragana: string): string {
  // biome-ignore lint/style/noNonNullAssertion: codePointAt always returns a number for a non-empty string
  return String.fromCodePoint(hiragana.codePointAt(0)! + 0x60);
}

/** Shift each character of a hiragana string to katakana. */
function shiftScript(hiragana: string): string {
  return [...hiragana].map(toKatakana).join('');
}

const GROUPS: KanaGroup[] = ['seion', 'dakuon', 'handakuon', 'youon'];
const SCRIPTS: KanaScript[] = ['hiragana', 'katakana'];

/** Every kana entry in the chart, in display order. */
export const KANA_CHART: readonly KanaEntry[] = SCRIPTS.flatMap((script) =>
  GROUPS.flatMap((group) =>
    HIRAGANA[group].map(([kana, romaji]) => ({
      kana: script === 'hiragana' ? kana : shiftScript(kana),
      romaji,
      script,
      group,
    })),
  ),
);

/** Filter the chart by script and/or group. Omitted filters match everything. */
export function kanaEntries(filter: { script?: KanaScript; group?: KanaGroup } = {}): KanaEntry[] {
  return KANA_CHART.filter(
    (e) =>
      (filter.script === undefined || e.script === filter.script) && (filter.group === undefined || e.group === filter.group),
  );
}

/** Romaji for a kana string as a single unit, or undefined when it is not in the chart. */
export function kanaToRomaji(kana: string): string | undefined {
  return KANA_CHART.find((e) => e.kana === kana)?.romaji;
}
