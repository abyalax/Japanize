import { enumerateValidSentences } from './generator';
import type { EnumerateOptions, GeneratedSentence, KosakataEntry, PolaEntry, ValidationResult } from './types';

/**
 * Japanese text carries no inter-word spaces (README section 8), so the
 * only normalization applied before exact-matching is stripping incidental
 * whitespace a user might type by habit. This is NOT fuzzy matching — any
 * other variation (wrong word, wrong particle, okurigana differences)
 * still fails — see DECISIONS.md #8.
 */
export function normalizeAnswer(raw: string): string {
  return raw.replace(/\s+/g, '');
}

/**
 * Precompute the full set of valid answers for one pola variant, suitable
 * for repeated {@link validateAnswer} calls against the same quiz prompt.
 * Thin, named wrapper around {@link enumerateValidSentences} so the
 * validator module has its own entry point independent of the generator's.
 */
export function buildAnswerKey(
  pola: PolaEntry,
  variantName: string,
  kosakata: readonly KosakataEntry[],
  options: EnumerateOptions = {},
): GeneratedSentence[] {
  return enumerateValidSentences(pola, variantName, kosakata, options);
}

/**
 * Check a user's typed answer against a precomputed answer key (from
 * {@link buildAnswerKey}). Exact-match only, per README section 8's
 * decision that this is sufficient for a lesson-1-sized vocabulary;
 * token-level matching against a tokenizer is explicitly out of scope
 * (README section 8, and not implemented here).
 */
export function validateAnswer(rawInput: string, answerKey: readonly GeneratedSentence[]): ValidationResult {
  const normalizedInput = normalizeAnswer(rawInput);
  const matchedSentence = answerKey.find((candidate) => normalizeAnswer(candidate.sentence) === normalizedInput);
  return {
    correct: matchedSentence !== undefined,
    matchedSentence,
    normalizedInput,
  };
}

/**
 * Re-derive, for an already-generated sentence, whether each conditional
 * particle in it was rendered correctly — i.e. re-run README section 7's
 * constraint check. Useful for giving specific feedback ("partikel に
 * hilang") rather than a bare right/wrong, as the README asks for.
 *
 * This re-derives from `sentence.slotFillers` using the exact same
 * {@link resolveConditional}-backed logic the generator used, so it can
 * never disagree with how the sentence was actually generated — it's
 * meant for checking a *reconstructed* candidate (e.g. one variant of a
 * user's free-text answer that a future tokenizer-based matcher has
 * already split into slot fillers), not as an alternate source of truth.
 */
export function explainConditionalParticles(
  sentence: GeneratedSentence,
): Array<{ conditional: string; required: boolean; rendered: boolean; ok: boolean }> {
  return sentence.tokens
    .filter((token) => token.kind === 'particle' && token.conditional !== undefined)
    .map((token) => {
      const required = !token.skipped;
      const rendered = token.text.length > 0;
      return {
        conditional: token.conditional as string,
        required,
        rendered,
        ok: required === rendered,
      };
    });
}
