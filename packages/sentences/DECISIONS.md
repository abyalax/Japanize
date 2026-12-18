# Design decisions

The task brief said: build only the engine from the data structures that
already exist, and decide (and document) anything left open. This file
is that documentation. Each item references the project `README.md`
section it relates to.

1. **The engine takes parsed in-memory data, never file paths.**
   `generateSentence`/`enumerateValidSentences`/etc. all take
   `KosakataEntry[]` / `PolaEntry[]` arrays. CSV/JSON parsing is offered
   as separate, pure-function helpers (`loadKosakataFromCsv`,
   `loadPolaFromJson`) that take **text**, not a path, and never call
   `fs`. This is what makes the same engine usable from the CLI host
   (Node `fs.readFileSync`) and the planned web host (`fetch` +
   IndexedDB, per the project's own memory notes) without any
   conditional/environment-detection code inside the engine.

2. **Hand-rolled CSV parser, no dependency.** The README doesn't name a
   CSV library, and pulling one in would work against "portable and
   easy to integrate" (extra transitive deps, possible CJS/ESM friction
   in a bundler). The parser (`src/data.ts`) is a small RFC4180-ish
   implementation: quoted fields, embedded commas, escaped `""`. It is
   not a general-purpose CSV library (no multi-line quoted fields, no
   custom delimiters) — it only needs to handle the one schema in
   section 2 of the README.

3. **`KosakataEntry` has known fields *and* a generic index signature.**
   Section 7 of the README explicitly asks for future constraint fields
   (e.g. a hypothetical で/に location rule) to follow "field
   boolean/kategori di kosakata + conditional path di pola" without
   new validator logic. An index signature typed
   `string | number | boolean | undefined` lets `resolveConditional`
   read any future field name generically — adding a new constraint
   later is a data change only, not an engine change.

4. **A generation run's "required slots" come from the chosen
   *variant's* `structure`, not the pola's full `slots` map.** Not every
   variant of a pola necessarily uses every slot the pola declares — pola
   6 ("usia")'s `tanya_casual`/`tanya_polite` variants don't reference
   slot `angka` at all, only `pernyataan` does. Deriving required slots
   from `slotsUsedIn(variant.structure)` means those two variants work
   today even though the `number` category has zero vocabulary (section
   10's documented gap) — only `pernyataan` fails, and with a message
   naming exactly what's missing.

5. **`verb_form` defaults to `"masu"`; other forms are typed but throw
   "not implemented".** Section 9 names ない/て/た as planned future verb
   forms, triggered by a new `verb_form` field at the pola level, without
   changing `kosakata.json`. `PolaVariant.verb_form` is typed as
   `"masu" | "nai" | "te" | "ta"` today so a future pola file can already
   set it, but `generateSentence`/`enumerateValidSentences` throw a clear
   `GenerationError` for anything other than `"masu"` rather than
   guessing an unspecified conjugation rule.

6. **Randomness is injectable (`rng: () => number`, defaults to
   `Math.random`).** Not asked for explicitly, but needed for the engine
   to be testable (the smoke test and example both use a seeded
   mulberry32 PRNG for reproducible output) and for a host to offer
   reproducible "daily quiz" seeds later.

7. **`enumerateValidSentences` has a combination cap (default 500),
   and throws past it rather than truncating.** Section 8 says
   precomputing every valid combination is "cukup" only "kalau ruang
   kosakatanya kecil" (small vocab) — it doesn't say what happens once
   it isn't small. Silently truncating would make `validateAnswer`
   wrongly reject otherwise-correct answers that fall outside the
   truncated subset, which is worse than failing loudly. The error
   message points at narrowing with `lessonFilter` or moving to the
   token-level tokenizer-based matching the README itself says is the
   real answer at scale (and which is explicitly out of this engine's
   scope).

8. **`validateAnswer` normalizes by stripping *all* whitespace, nothing
   else.** Section 8 notes Japanese text has no inter-word spaces, so any
   whitespace in typed input is incidental, not meaningful — stripping it
   avoids failing a correct answer over a stray space. This is still
   exact-match per the README's own stated sufficiency for lesson 1; no
   other normalization (half/full-width, kana variants, etc.) is applied,
   since the README doesn't ask for it and silently "fixing" input would
   mask real mistakes a quiz should catch.

9. **A skipped conditional particle stays in the `tokens` array** (as
   `{ text: "", skipped: true }`) instead of being omitted. Section 6,
   point 6 asks for a structured representation "untuk membuat distractor
   dan untuk scoring" — a future distractor generator needs to see *where*
   a particle would have gone even when this particular combination
   skips it.

10. **Package is plain ESM TypeScript, zero runtime dependencies,
    `typescript`+`tsx` as the only dev dependencies.** Keeps it a drop-in
    workspace package (e.g. `packages/core` in the `japanize` pnpm
    monorepo) or a standalone install in any Node ≥18 or
    bundler-based project, without pulling in a transitive dependency
    tree.

11. **The `number`-category data gap (section 10) is not patched with
    placeholder vocabulary.** The brief scopes this task to the engine
    only. `generateSentence` surfaces the gap as a specific
    `GenerationError` (naming the slot, the categories it accepts, and
    the pola/variant) instead of crashing unhelpfully or silently
    returning an empty/garbage sentence, so a host app can detect and
    message around it.
