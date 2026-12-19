# @japanize/sentences

Rules-based slot-filling engine for the Japanese sentence-pattern (*pola*)
quiz, built directly from the two data structures documented in the
project's `README.md` (`kosakata_lesson_N.csv` + `pola_lesson_N.json`).

**Scope:** this package is only the engine — the four components the
README's architecture section calls for (data layer types + loaders,
conjugation module, generator, validator). It does not include a CLI,
a UI, distractor generation, or free-text tokenizer-based matching;
those are explicitly future work per the project README (sections 8–10).

The CLI uses this engine through the `/kalimat` command (`apps/cli/src/lib/pola.ts`).

**Portability:** the engine has **zero runtime dependencies** and never
touches the filesystem, `Math.random` directly (it's injectable), or any
Node-only API. It's plain TypeScript compiled to ESM, so it works the
same from a Node CLI (`apps/cli`) and from a browser/web host
(`apps/web`) — pass in whatever your platform already read from disk,
`fetch`, or IndexedDB.

See `DECISIONS.md` for every design decision made where the project
README left something open (field naming, caps, error handling, etc.).

## Quick start

```ts
import {
  loadKosakataFromCsv,
  loadPolaFromJson,
  generateSentence,
  buildAnswerKey,
  validateAnswer,
} from "@japanize/sentences";

// 1. Host app reads the files however fits its environment, and hands
//    the engine plain text — the engine does not read files itself.
const kosakata = loadKosakataFromCsv(csvText);
const polaList = loadPolaFromJson(jsonText);

// 2. Generate a quiz prompt.
const pola = polaList.find((p) => p.id === 5)!;
const prompt = generateSentence(pola, kosakata);
console.log(prompt.sentence); // e.g. "あなたもどいつです"

// 3. Build the answer key once per prompt, validate as many typed
//    answers against it as you like.
const answerKey = buildAnswerKey(pola, prompt.variantName, kosakata);
const result = validateAnswer(userTypedAnswer, answerKey);
console.log(result.correct);
```

## API reference

### Data loaders (`loadKosakataFromCsv`, `loadPolaFromJson`)

Turn raw CSV/JSON **text** into typed, cross-validated arrays. Both throw
`DataValidationError` with a specific, actionable message — a missing
required CSV column, a duplicate `id`, a pola variant referencing a slot
it never declared, a `conditional` pointing outside its own variant.

### Conjugation (`conjugate(dictionaryForm, verbGroup)`)

Implements the project README's rule-based ます-form derivation exactly
(section 5): ru-verb (drop る), u-verb (gojuon う→い row, including the
る-ending case — disambiguated by the `verb_group` tag, never by
spelling), and irregular (`する`/`くる`, manual table). Throws
`ConjugationError` when the input doesn't fit its declared group.

### Generator (`generateSentence`, `enumerateValidSentences`, `getSlotCandidates`)

- `generateSentence(pola, kosakata, options?)` — produces one random,
  fully-rendered `GeneratedSentence` (the final string *and* a structured
  token list, per the README's request in section 6, point 6, for
  downstream distractor/scoring work this package doesn't itself build).
  `options.variant` pins a specific variant; `options.rng` lets a host
  make generation deterministic/reproducible; `options.lessonFilter`
  restricts candidate vocabulary to given lesson number(s).
- `enumerateValidSentences(pola, variantName, kosakata, options?)` —
  exhaustively renders **every** valid sentence for one variant (the
  cartesian product of each used slot's candidates), per the README
  section 8 "precompute all valid combinations" approach. Throws past
  `options.maxCombinations` (default 500) rather than silently
  truncating — see DECISIONS.md #7.
- `getSlotCandidates(pola, slotName, kosakata, lessonFilter?)` — exposed
  so a host UI can check "does this slot have any vocabulary yet?" (e.g.
  the documented `number`-category gap for pola 6) before attempting to
  generate.

### Validator (`buildAnswerKey`, `validateAnswer`, `explainConditionalParticles`)

- `buildAnswerKey(pola, variantName, kosakata, options?)` — named wrapper
  around `enumerateValidSentences` for validator call sites.
- `validateAnswer(rawInput, answerKey)` — exact-match against the answer
  key after stripping incidental whitespace (Japanese has no inter-word
  spaces, so this guards only against accidental spaces, not any other
  variation — see DECISIONS.md #8). Returns `{ correct, matchedSentence,
  normalizedInput }`.
- `explainConditionalParticles(sentence)` — re-derives, per already-used
  conditional particle, whether it was required and whether it was
  rendered, for specific feedback ("partikel に hilang") instead of a
  bare boolean, per README section 7.

### Errors

All exported error classes extend `EngineError`, so a host can catch
broadly (`err instanceof EngineError`) or narrowly
(`DataValidationError` / `ConjugationError` / `GenerationError`).

## Known gaps inherited from the data (not this engine's to fix)

- Pola 6 ("usia")'s `pernyataan` variant needs kosakata category
  `number`, which lesson 1's CSV doesn't have yet (project README
  section 10). `generateSentence`/`enumerateValidSentences` throw a
  `GenerationError` naming the missing slot/category — this is
  expected until that vocabulary is added; the other two variants of
  the same pola (`tanya_casual`, `tanya_polite`) don't need it and work
  today.
- Token-level answer matching (tokenizer-based, for free-form input at
  larger vocabulary sizes) is explicitly out of scope per README
  section 8 and is not implemented here.
- Distractor generation (README section 10) is not implemented; the
  structured `tokens`/`slotFillers` output exists specifically so a
  future distractor module has what it needs without engine changes.
