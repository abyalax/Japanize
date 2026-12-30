// Guard kosakata: semua kata Jepang di grammar.json dan lesson.json harus ada di kosakata.csv.

export const SPLIT = /[\s\u3000、。？！?!.,]+/;
export const PARTICLES = new Set('は が を に へ で と も の か から まで や ね よ な'.split(' '));
const EXTRA = new Set(
  'です ですか じゃ では ありません じゃありません ではありません はい いいえ ますか ません ました ませんでした たい たいです'.split(
    ' ',
  ),
);
const COPULA = ['ではありませんでした', 'じゃありませんでした', 'ではありません', 'じゃありません', 'でした', 'です'];

const GODAN_TE: Record<string, string> = {
  い: 'って',
  ち: 'って',
  り: 'って',
  み: 'んで',
  び: 'んで',
  に: 'んで',
  き: 'いて',
  ぎ: 'いで',
  し: 'して',
};

/** Konjugasi dari bentuk ます. Kelas verba tidak ada di CSV, jadi bentuk て godan dan ichidan sama-sama diterima. */
function verbForms(form: string): string[] {
  const stem = form.slice(0, -2);
  const te = GODAN_TE[stem.slice(-1)];
  const endings = ['ましょう', 'ました', 'ません', 'ませんでした', 'ますか', 'ませんか', 'ましたか', 'たい', 'たいです', 'て'];

  return [
    ...endings.map((ending) => stem + ending),
    ...(te ? [stem.slice(0, -1) + te] : []),
    ...(stem === 'いき' ? ['いって'] : []),
  ];
}

/** Peta bentuk kata -> lesson pertama yang mengajarkannya, termasuk konjugasi dan `varian:` di kolom notes. */
export function buildVocab(rows: readonly (readonly string[])[]): Map<string, number> {
  const vocab = new Map<string, number>();

  for (const row of rows) {
    // baris rusak sudah dilaporkan pemanggil; jangan sampai lolos sebagai kosakata
    if (row.length !== 7) continue;

    const [, word = '', category, , , lesson, notes = ''] = row;
    const base = word.replace(/[～\s]/g, '');
    const forms = base.split(/[（）]/).filter(Boolean);
    forms.push(base.replace(/[（）]/g, ''), ...forms.map((form) => form.replace(/［[^］]*］/g, '')));
    const variant = /varian:\s*([^\s;,]+)/.exec(notes)?.[1];
    if (variant) forms.push(variant);

    for (const form of [...forms]) {
      if (category === 'verb' && form.endsWith('ます')) forms.push(...verbForms(form));
      if (category === 'adjective_i' && form.endsWith('い')) {
        const stem = form.slice(0, -1);
        forms.push(`${stem}くない`, `${stem}くなかった`);
      }
    }

    for (const form of forms) {
      vocab.set(form, Math.min(Number(lesson), vocab.get(form) ?? Number.POSITIVE_INFINITY));
    }
  }

  return vocab;
}

export function introducedAt(vocab: ReadonlyMap<string, number>, token: string): number | undefined {
  const exact = vocab.get(token);
  if (exact !== undefined) return exact;

  // angka + satuan, mis. 9じ
  const counter = /^[0-9０-９]+(.+)$/.exec(token)?.[1];
  if (counter) return vocab.get(counter) ?? vocab.get(`ー${counter}`);

  for (const ending of COPULA) {
    if (token.endsWith(ending)) {
      const base = vocab.get(token.slice(0, -ending.length));
      if (base !== undefined) return base;
    }
  }

  return undefined;
}

/** Partikel, akhiran kopula, dan nama orang (～さん) tidak perlu ada di kosakata. */
export const isKnown = (vocab: ReadonlyMap<string, number>, token: string): boolean =>
  PARTICLES.has(token) || EXTRA.has(token) || token.endsWith('さん') || introducedAt(vocab, token) !== undefined;

interface GuardGrammar {
  id: string;
  examples: { ja: string; tokens: string[] }[];
}

interface GuardPola {
  id: number | string;
  lesson: number;
  slots: Record<string, unknown>;
  variants: Record<string, { structure: object[] }>;
}

/** Kata tak dikenal di hasil akhir (data lama maupun baru). Kosong = lolos. */
export function guardVocabulary(
  vocab: ReadonlyMap<string, number>,
  grammar: readonly GuardGrammar[],
  lesson: readonly GuardPola[],
  /** isi kolom `word` apa adanya; `words` pada slot harus persis sama */
  words: ReadonlySet<string>,
): string[] {
  const problems: string[] = [];
  const check = (where: string, text: string): void => {
    const tokens = text.split(SPLIT).filter(Boolean);

    for (const [index, token] of tokens.entries()) {
      // います setelah bentuk て adalah bantu "sedang", bukan kosakata
      const auxiliary = token === 'います' && /[てで]$/.test(tokens[index - 1] ?? '');
      // tokens bisa memisah stem dan たい: いき + たいです
      const wanted = tokens[index + 1]?.startsWith('たい') ? `${token}たい` : token;
      if (!auxiliary && !isKnown(vocab, wanted)) problems.push(`${where}: "${token}" tidak ada di kosakata.csv`);
    }
  };

  for (const entry of grammar) {
    for (const example of entry.examples) {
      check(`grammar.json ${entry.id} "${example.ja}"`, example.tokens.join(' '));
    }
  }

  for (const pola of lesson) {
    const where = `lesson.json pola ${pola.id}`;

    for (const variant of Object.values(pola.variants)) {
      for (const token of variant.structure) {
        if ('fixed' in token) check(where, String(token.fixed));
      }
    }

    for (const slot of Object.values(pola.slots)) {
      for (const word of (slot as { words?: string[] }).words ?? []) {
        if (!words.has(word)) problems.push(`${where}: "${word}" di slot tidak ada di kosakata.csv`);
      }
    }
  }

  return [...new Set(problems)];
}
