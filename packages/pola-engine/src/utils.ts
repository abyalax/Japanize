import { GenerationError } from './errors';
import type { KosakataEntry, PolaToken } from './types';

/** Pick a uniformly random element. `rng` must return a float in [0, 1),
 * same contract as Math.random — see DECISIONS.md #6. */
export function pickRandom<T>(items: readonly T[], rng: () => number): T {
  if (items.length === 0) {
    throw new GenerationError('pickRandom called with an empty array.');
  }
  const index = Math.floor(rng() * items.length);
  // Guard the (practically impossible, but rng() could theoretically
  // return exactly 1) edge case of index === items.length.
  return items[Math.min(index, items.length - 1)] as T;
}

/**
 * Resolve a pola `conditional` path (format `"<slotName>.<fieldName>"`,
 * e.g. `"time.require_ni"`) against the kosakata entries chosen to fill
 * each slot, and return whether the condition holds.
 *
 * This is the single implementation of the rule README sections 3/7 ask
 * for: "field boolean/kategori di kosakata + conditional path di pola,
 * bukan logic khusus per constraint yang di-hardcode". Both the generator
 * (deciding whether to render a particle) and the validator (re-deriving
 * the same decision to check a constraint) call this function, so a new
 * conditional field (e.g. a future `require_de`) needs zero code changes
 * here — only new data.
 */
export function resolveConditional(conditional: string, slotFillers: Readonly<Record<string, KosakataEntry>>): boolean {
  const dotIndex = conditional.indexOf('.');
  if (dotIndex === -1) {
    throw new GenerationError(`Malformed conditional path "${conditional}" — expected "<slot>.<field>".`);
  }
  const slotName = conditional.slice(0, dotIndex);
  const fieldName = conditional.slice(dotIndex + 1);

  const entry = slotFillers[slotName];
  if (!entry) {
    throw new GenerationError(
      `Conditional "${conditional}" refers to slot "${slotName}", which has ` +
        `no filler in this variant (is it actually used in the structure?).`,
    );
  }

  return Boolean(entry[fieldName]);
}

/** Normalize a `lessonFilter` option (number | number[] | undefined) into
 * a predicate over a kosakata entry's `lesson` field. */
export function lessonPredicate(lessonFilter: number | number[] | undefined): (entry: KosakataEntry) => boolean {
  if (lessonFilter === undefined) return () => true;
  const allowed = Array.isArray(lessonFilter) ? lessonFilter : [lessonFilter];
  return (entry) => allowed.includes(entry.lesson);
}

/** Distinct slot names actually referenced by a variant's structure, in
 * first-appearance order. A pola's `slots` map can declare more slots
 * than any single variant uses — see DECISIONS.md #4. */
export function slotsUsedIn(structure: readonly PolaToken[]): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];
  for (const token of structure) {
    if ('slot' in token && !seen.has(token.slot)) {
      seen.add(token.slot);
      ordered.push(token.slot);
    }
  }
  return ordered;
}
