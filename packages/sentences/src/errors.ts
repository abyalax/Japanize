/** Base class for every error the engine throws. Lets a host app do
 * `if (err instanceof EngineError)` without enumerating subclasses. */
export class EngineError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

/** Malformed or inconsistent input data (bad CSV row, pola referencing a
 * slot that isn't declared, etc). Thrown while loading/validating data. */
export class DataValidationError extends EngineError {}

/** Could not conjugate a verb (unknown dictionary form for its
 * verb_group, or an unrecognized u-verb ending). */
export class ConjugationError extends EngineError {}

/** Could not generate a sentence (no kosakata candidates for a required
 * slot, unknown variant name, unsupported verb_form, etc). This is the
 * error a host will see for the documented "number" category gap —
 * see DECISIONS.md #11. */
export class GenerationError extends EngineError {}
