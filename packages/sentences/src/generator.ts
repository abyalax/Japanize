import { conjugate } from './conjugation';
import { GenerationError } from './errors';
import type {
  EnumerateOptions,
  GeneratedSentence,
  GeneratedToken,
  GenerateOptions,
  KosakataEntry,
  PolaEntry,
  PolaToken,
  PolaVariant,
} from './types';
import { lessonPredicate, pickRandom, resolveConditional, slotsUsedIn } from './utils';

/** Safety cap used by {@link enumerateValidSentences} when the caller
 * doesn't supply one — see DECISIONS.md #7. */
export const DEFAULT_MAX_COMBINATIONS = 500;

function resolveVariant(
  pola: PolaEntry,
  variantName: string | undefined,
  rng: () => number,
): { name: string; variant: PolaVariant } {
  const names = Object.keys(pola.variants);
  if (names.length === 0) {
    throw new GenerationError(`Pola ${pola.id} ("${pola.topic}") declares no variants.`);
  }
  const name = variantName ?? pickRandom(names, rng);
  const variant = pola.variants[name];
  if (!variant) {
    throw new GenerationError(
      `Pola ${pola.id} ("${pola.topic}") has no variant "${variantName}". Known variants: ${names.join(', ')}.`,
    );
  }
  return { name, variant };
}

/** Candidate kosakata entries for one slot of one pola, after category and
 * lesson filtering. Exported because a host UI may want to show "N words
 * available" or detect the documented data gaps itself before generating. */
export function getSlotCandidates(
  pola: PolaEntry,
  slotName: string,
  kosakata: readonly KosakataEntry[],
  lessonFilter?: number | number[],
): KosakataEntry[] {
  const slotDef = pola.slots[slotName];
  if (!slotDef) {
    throw new GenerationError(
      `Pola ${pola.id} ("${pola.topic}") has no slot "${slotName}" declared ` +
        `under "slots", but a variant's structure references it.`,
    );
  }
  const lessonOk = lessonPredicate(lessonFilter);
  const excluded = slotDef.exclude_subcategory ?? [];
  return kosakata.filter(
    (entry) =>
      slotDef.category.includes(entry.category) &&
      !excluded.includes(entry.subcategory ?? '') &&
      (slotDef.words?.includes(entry.word) ?? true) &&
      // kosakata hanya dari lesson pola ini atau sebelumnya
      entry.lesson <= pola.lesson &&
      lessonOk(entry),
  );
}

/** Buang placeholder `～` dan bacaan alternatif dalam kurung, mis. `この～`, `いい（よい）`. */
const surface = (word: string): string => word.replace(/～|（[^）]*）/g, '');

/** Akhiran yang menempel pada stem: ます, ますか, ません, ました, ませんでした. */
const MASU_ENDING = /^ま(す|せん|した)/;

const tokenText = (token: PolaToken | undefined): string => {
  if (!token) return '';
  if ('fixed' in token) return token.fixed;
  return 'ending' in token ? token.ending : '';
};

/** Render one slot token's text, conjugating when the chosen entry is a
 * verb. Shared by both single-shot generation and exhaustive enumeration. */
function renderSlotText(entry: KosakataEntry, variant: PolaVariant): string {
  if (!entry.verb_group) return surface(entry.word);

  const verbForm = variant.verb_form ?? 'masu';
  if (verbForm !== 'masu') {
    // README section 9 earmarks ない/て/た as future work; we don't guess.
    throw new GenerationError(`verb_form "${verbForm}" is not implemented yet (only "masu" is). See DECISIONS.md #5.`);
  }
  const dictionaryForm = entry.dictionary_form ?? entry.word;
  return conjugate(dictionaryForm, entry.verb_group).masuForm;
}

/** Render a fully-chosen variant (every used slot already assigned an
 * entry) into a GeneratedSentence. Pure — no randomness happens here. */
function renderVariant(
  pola: PolaEntry,
  variantName: string,
  variant: PolaVariant,
  slotFillers: Readonly<Record<string, KosakataEntry>>,
): GeneratedSentence {
  const tokens: GeneratedToken[] = [];

  for (const [position, token] of variant.structure.entries()) {
    if ('slot' in token) {
      const entry = slotFillers[token.slot];
      if (!entry) {
        // Should be unreachable if callers used slotsUsedIn() to size
        // slotFillers, but guarded for anyone constructing it by hand.
        throw new GenerationError(`No filler chosen for slot "${token.slot}" in variant "${variantName}".`);
      }
      const text = renderSlotText(entry, variant);
      // kosakata verb ditulis dalam bentuk ます; tanpa ini hasilnya "おきますません"
      const takesStem = entry.category === 'verb' && MASU_ENDING.test(tokenText(variant.structure[position + 1]));
      tokens.push({
        kind: 'slot',
        text: takesStem ? text.replace(/ます$/, '') : text,
        slotName: token.slot,
        entry,
      });
    } else if ('particle' in token) {
      if (token.conditional) {
        const shouldRender = resolveConditional(token.conditional, slotFillers);
        tokens.push({
          kind: 'particle',
          text: shouldRender ? token.particle : '',
          conditional: token.conditional,
          skipped: !shouldRender,
        });
      } else {
        tokens.push({ kind: 'particle', text: token.particle });
      }
    } else if ('fixed' in token) {
      tokens.push({ kind: 'fixed', text: token.fixed });
    } else {
      tokens.push({ kind: 'ending', text: token.ending });
    }
  }

  return {
    polaId: pola.id,
    topic: pola.topic,
    variantName,
    hint: variant.hint,
    sentence: tokens.map((t) => t.text).join(''),
    tokens,
    slotFillers: { ...slotFillers },
  };
}

/** Like {@link getSlotCandidates}, but throws a descriptive {@link GenerationError} when a used slot has none. */
function requireSlotCandidates(
  pola: PolaEntry,
  slotName: string,
  variantName: string,
  kosakata: readonly KosakataEntry[],
  lessonFilter?: number | number[],
): KosakataEntry[] {
  const candidates = getSlotCandidates(pola, slotName, kosakata, lessonFilter);
  if (candidates.length === 0) {
    const slotDef = pola.slots[slotName];
    throw new GenerationError(
      `No kosakata candidates for slot "${slotName}" (category: ` +
        `${slotDef?.category.join(', ')}) in pola ${pola.id} ("${pola.topic}"), ` +
        `variant "${variantName}". Is this category's vocabulary not added yet?`,
    );
  }
  return candidates;
}

/**
 * Generate one random sentence from a pola, per README section 6.
 *
 * Only slots actually referenced by the chosen variant's `structure` are
 * filled (see DECISIONS.md #4) — a variant that doesn't use a slot never
 * requires that slot's category to have candidates.
 *
 * @throws {GenerationError} if the variant name is unknown, a used slot
 *   has zero kosakata candidates (e.g. the documented "number" category
 *   gap), or the variant asks for an unimplemented verb_form.
 */
export function generateSentence(
  pola: PolaEntry,
  kosakata: readonly KosakataEntry[],
  options: GenerateOptions = {},
): GeneratedSentence {
  const rng = options.rng ?? Math.random;
  const { name: variantName, variant } = resolveVariant(pola, options.variant, rng);

  const slotFillers: Record<string, KosakataEntry> = {};
  for (const slotName of slotsUsedIn(variant.structure)) {
    const candidates = requireSlotCandidates(pola, slotName, variantName, kosakata, options.lessonFilter);
    // hindari "ini buku atau buku?" / "dari Senin sampai Senin"
    const used = new Set(Object.values(slotFillers).map((entry) => entry.arti));
    const unused = candidates.filter((entry) => !used.has(entry.arti));
    slotFillers[slotName] = pickRandom(unused.length > 0 ? unused : candidates, rng);
  }

  return renderVariant(pola, variantName, variant, slotFillers);
}

/**
 * Exhaustively render every valid sentence for one variant, by taking the
 * cartesian product of each used slot's candidates. This backs the
 * "precompute all valid combinations" approach README section 8 says is
 * sufficient for a small lesson-1-sized vocabulary.
 *
 * @throws {GenerationError} for the same reasons as {@link generateSentence},
 *   plus when the true combination count exceeds `maxCombinations`
 *   (default {@link DEFAULT_MAX_COMBINATIONS}) — see DECISIONS.md #7.
 */
export function enumerateValidSentences(
  pola: PolaEntry,
  variantName: string,
  kosakata: readonly KosakataEntry[],
  options: EnumerateOptions = {},
): GeneratedSentence[] {
  const variant = pola.variants[variantName];
  if (!variant) {
    throw new GenerationError(
      `Pola ${pola.id} ("${pola.topic}") has no variant "${variantName}". ` +
        `Known variants: ${Object.keys(pola.variants).join(', ')}.`,
    );
  }

  const slotNames = slotsUsedIn(variant.structure);
  const candidateLists: KosakataEntry[][] = slotNames.map((slotName) =>
    requireSlotCandidates(pola, slotName, variantName, kosakata, options.lessonFilter).filter(
      (entry) => options.slotMeanings?.[slotName] === undefined || entry.arti === options.slotMeanings[slotName],
    ),
  );

  const totalCombinations = candidateLists.reduce((acc, list) => acc * list.length, 1);
  const maxCombinations = options.maxCombinations ?? DEFAULT_MAX_COMBINATIONS;
  if (totalCombinations > maxCombinations) {
    throw new GenerationError(
      `Variant "${variantName}" of pola ${pola.id} ("${pola.topic}") has ` +
        `${totalCombinations} valid combinations, over the cap of ${maxCombinations}. ` +
        `Exact-match precomputation (README section 8) is only meant for small ` +
        `vocabularies — narrow with lessonFilter, raise maxCombinations deliberately, ` +
        `or move to token-level answer matching instead.`,
    );
  }

  const results: GeneratedSentence[] = [];
  const indices = new Array<number>(slotNames.length).fill(0);

  // Iterative odometer-style cartesian product — avoids recursion depth
  // concerns if a future lesson adds many slots.
  if (slotNames.length === 0) {
    results.push(renderVariant(pola, variantName, variant, {}));
    return results;
  }

  while (true) {
    const slotFillers: Record<string, KosakataEntry> = {};
    for (let i = 0; i < slotNames.length; i++) {
      const slotName = slotNames[i] as string;
      const list = candidateLists[i] as KosakataEntry[];
      slotFillers[slotName] = list[indices[i] as number] as KosakataEntry;
    }
    results.push(renderVariant(pola, variantName, variant, slotFillers));

    // increment the odometer
    let cursor = slotNames.length - 1;
    while (cursor >= 0) {
      indices[cursor] = (indices[cursor] as number) + 1;
      if ((indices[cursor] as number) < (candidateLists[cursor] as KosakataEntry[]).length) {
        break;
      }
      indices[cursor] = 0;
      cursor--;
    }
    if (cursor < 0) break;
  }

  return results;
}
