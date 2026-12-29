// Types

// Conjugation module (README section 5)
export { conjugate } from './conjugation';
// Data loaders (CSV/JSON -> typed, validated engine input)
export { loadKosakataFromCsv, loadPolaFromJson } from './data';
// Errors
export { ConjugationError, DataValidationError, EngineError, GenerationError } from './errors';
// Generator (README section 6)
export {
  DEFAULT_MAX_COMBINATIONS,
  enumerateValidSentences,
  generateSentence,
  getSlotCandidates,
} from './generator';
// Sesi latihan pola (CLI dan web)
export {
  buildPolaSession,
  DEFAULT_POLA_COUNT,
  judgePola,
  type PolaBank,
  PolaError,
  type PolaExercise,
  type PolaGrade,
  type PolaSession,
  type PolaSessionOptions,
  type PolaVerdict,
  type Rng,
} from './session';
export type {
  ConjugationResult,
  EnumerateOptions,
  GeneratedSentence,
  GeneratedToken,
  GenerateOptions,
  KosakataEntry,
  PolaEntry,
  PolaSlotDef,
  PolaToken,
  PolaVariant,
  ValidationResult,
  VerbForm,
  VerbGroup,
} from './types';
// Shared utilities (exposed for advanced hosts, e.g. a future distractor
// generator that needs the same conditional-resolution logic)
export { resolveConditional, slotsUsedIn } from './utils';
// Validator (README sections 7-8)
export { buildAnswerKey, explainConditionalParticles, normalizeAnswer, validateAnswer } from './validator';
