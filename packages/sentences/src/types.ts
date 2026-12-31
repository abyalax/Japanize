/**
 * Core data types for the sentences.
 *
 * These mirror the two data structures documented in the project README
 * (`kosakata_lesson_N.csv` and `pola_lesson_N.json`) almost field-for-field.
 * The engine never reads files itself (see DECISIONS.md #1) — a host app
 * (CLI, web, tests) parses its own data source into these shapes and passes
 * plain arrays/objects in.
 */

/** How a verb's ます-form is derived from its dictionary form. */
export type VerbGroup = 'ru-verb' | 'u-verb' | 'irregular';

/** Which verb form a variant renders. Only "masu" is implemented today —
 * see DECISIONS.md #5 for why the others are typed but not supported yet. */
export type VerbForm = 'masu' | 'nai' | 'te' | 'ta';

/** A single vocabulary entry from `kosakata_lesson_N.csv`.
 *
 * Only `id`, `word`, `category`, `arti` and `lesson` are always present.
 * Everything else is lesson/category-specific. The index signature keeps
 * the type open for fields introduced by future lessons (e.g. a location
 * particle flag) without any change to the engine — see DECISIONS.md #3.
 */
export interface KosakataEntry {
  id: string;
  word: string;
  category: string;
  subcategory?: string;
  arti: string;
  lesson: number;
  notes?: string;

  // verb-specific (present only when category/word is a verb)
  verb_group?: VerbGroup;
  /** Dictionary form used by the conjugation module. Falls back to `word`
   * when omitted, per the README's field table ("khusus verb jika `word`
   * bukan bentuk kamus"). */
  dictionary_form?: string;

  // time-specific (present only for `category: "time"` entries)
  time_type?: 'specific_time' | 'frequency';
  require_ni?: boolean;

  // open for future per-lesson constraint fields (e.g. `require_de`)
  [extraField: string]: string | number | boolean | undefined;
}

/** `pola.slots.<name>` — which kosakata categories may fill this slot. */
export interface PolaSlotDef {
  category: string[];
  /** Buang kata dengan `subcategory` berikut dari slot ini (mis. first_person agar pola tanya tidak memakai "saya"). */
  exclude_subcategory?: string[];
  /** Bila diisi, hanya kata (kolom `word`) ini yang boleh mengisi slot, supaya kalimatnya masuk akal. */
  words?: string[];
}

export type PolaToken = { slot: string } | { particle: string; conditional?: string } | { fixed: string } | { ending: string };

export interface PolaVariant {
  structure: PolaToken[];
  notes?: string;
  /** Petunjuk arti (Indonesia) yang membedakan varian ini di soal, mis. "tanya, bentuk sopan". */
  hint?: string;
  /** Verb form to render for any verb slot in this variant. Defaults to
   * "masu" when omitted (see DECISIONS.md #5). */
  verb_form?: VerbForm;
}

export interface PolaEntry {
  id: number;
  topic: string;
  lesson: number;
  slots: Record<string, PolaSlotDef>;
  variants: Record<string, PolaVariant>;
}

/** Result of conjugating a verb to its ます-form. */
export interface ConjugationResult {
  stem: string;
  masuForm: string;
}

/** One rendered token of a generated sentence, kept even when the token
 * contributed no text (a skipped conditional particle) — see
 * DECISIONS.md #9. This is the "structured representation" the README
 * asks for in section 6, point 6. */
export interface GeneratedToken {
  kind: 'slot' | 'particle' | 'fixed' | 'ending';
  /** Rendered text for this token; "" when skipped. */
  text: string;
  /** Present when kind === "slot". */
  slotName?: string;
  /** The kosakata entry chosen to fill the slot, when kind === "slot". */
  entry?: KosakataEntry;
  /** Present when kind === "particle" and it carried a `conditional`. */
  conditional?: string;
  /** True when a conditional particle was not rendered. */
  skipped?: boolean;
}

export interface GeneratedSentence {
  polaId: number;
  topic: string;
  variantName: string;
  /** `hint` milik varian, bila ada. */
  hint?: string;
  sentence: string;
  tokens: GeneratedToken[];
  /** Convenience map from slot name to the kosakata entry chosen for it. */
  slotFillers: Record<string, KosakataEntry>;
}

export interface GenerateOptions {
  /** Force a specific variant instead of picking one at random. */
  variant?: string;
  /** Restrict candidate kosakata to these lesson number(s). */
  lessonFilter?: number | number[];
  /** Injectable RNG for deterministic/reproducible generation (tests,
   * seeded daily quizzes). Must return a float in [0, 1). Defaults to
   * Math.random — see DECISIONS.md #6. */
  rng?: () => number;
}

export interface EnumerateOptions {
  lessonFilter?: number | number[];
  /** Restrict each used slot to vocabulary entries with this Indonesian meaning. */
  slotMeanings?: Readonly<Record<string, string>>;
  /** Safety cap on the number of combinations precomputed — see
   * DECISIONS.md #7. Throws EngineError if the true combination count
   * would exceed this. */
  maxCombinations?: number;
}

export interface ValidationResult {
  correct: boolean;
  /** The matching precomputed sentence, when correct. */
  matchedSentence?: GeneratedSentence;
  /** The exact string that was compared against, after normalization. */
  normalizedInput: string;
}
