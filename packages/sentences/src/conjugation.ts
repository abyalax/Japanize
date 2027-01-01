import { ConjugationError } from './errors';
import type { ConjugationResult, VerbGroup } from './types';

/**
 * u-verb ending → ます-stem ending, per the gojuon table in README section 5.
 * る is intentionally included: a u-verb's dictionary form can end in る
 * (e.g. 乗る/のる), which is indistinguishable from a ru-verb's ending by
 * spelling alone. Disambiguation is NOT done here — it is the data's job:
 * the `verb_group` field on the kosakata entry tells us which rule to run,
 * so this table only ever gets reached for entries already tagged "u-verb".
 */
const U_VERB_ENDING_MAP: Readonly<Record<string, string>> = {
  う: 'い',
  く: 'き',
  ぐ: 'ぎ',
  す: 'し',
  つ: 'ち',
  ぬ: 'に',
  ぶ: 'び',
  む: 'み',
  る: 'り',
};

/** Manual lookup for irregular verbs (README section 5). Extend this table
 * if a future lesson introduces another irregular verb. */
const IRREGULAR_MASU_FORMS: Readonly<Record<string, string>> = {
  する: 'します',
  くる: 'きます',
};

/**
 * Derive the ます-stem and ます-form of a verb from its dictionary form and
 * verb_group, per README section 5. Pure and synchronous — safe to call
 * from the generator on every slot-fill.
 *
 * @throws {ConjugationError} if the dictionary form doesn't fit the
 *   declared verb_group (e.g. a "ru-verb" that doesn't end in る, or an
 *   irregular verb outside the manual table).
 */
export function conjugate(dictionaryForm: string, verbGroup: VerbGroup): ConjugationResult {
  switch (verbGroup) {
    case 'irregular': {
      // Handle compound verbs ending with する
      if (dictionaryForm.endsWith('する')) {
        const base = dictionaryForm.slice(0, -2);
        const masuForm = `${base}します`;
        return { stem: base, masuForm };
      }

      const masuForm = IRREGULAR_MASU_FORMS[dictionaryForm];
      if (!masuForm) {
        throw new ConjugationError(
          `No irregular conjugation registered for "${dictionaryForm}". ` +
            `Known irregular verbs: ${Object.keys(IRREGULAR_MASU_FORMS).join(', ')}.`,
        );
      }
      return { stem: masuForm.slice(0, -2), masuForm };
    }

    case 'ru-verb': {
      if (!dictionaryForm.endsWith('る')) {
        throw new ConjugationError(`"${dictionaryForm}" is tagged verb_group "ru-verb" but doesn't end in る.`);
      }
      const stem = dictionaryForm.slice(0, -1);
      return { stem, masuForm: `${stem}ます` };
    }

    case 'u-verb': {
      const lastChar = dictionaryForm.slice(-1);
      const replacement = U_VERB_ENDING_MAP[lastChar];
      if (!replacement) {
        throw new ConjugationError(
          `"${dictionaryForm}" ends in "${lastChar}", which isn't a recognized u-verb (gojuon u-row) ending.`,
        );
      }
      const stem = dictionaryForm.slice(0, -1) + replacement;
      return { stem, masuForm: `${stem}ます` };
    }

    default: {
      // Exhaustiveness guard: if VerbGroup gains a member, this is a
      // compile error here rather than a silent wrong answer at runtime.
      const _exhaustive: never = verbGroup;
      throw new ConjugationError(`Unknown verb_group: ${String(_exhaustive)}`);
    }
  }
}
