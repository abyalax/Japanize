import { DataValidationError } from './errors';
import type { KosakataEntry, PolaEntry } from './types';
import { slotsUsedIn } from './utils';

const REQUIRED_KOSAKATA_FIELDS = ['id', 'word', 'category', 'arti', 'lesson'] as const;

const BOOLEAN_FIELDS = new Set(['require_ni']);
const NUMBER_FIELDS = new Set(['lesson']);

/**
 * Minimal RFC4180-ish CSV row splitter: handles quoted fields, embedded
 * commas inside quotes, and escaped quotes (`""`). Hand-rolled rather than
 * pulling in a dependency — see DECISIONS.md #2. Not a general CSV
 * library: no multi-line quoted fields, no custom delimiters.
 */
function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  // Normalize line endings so \r\n and \n behave the same.
  const normalized = text.replace(/\r\n/g, '\n');

  for (let i = 0; i < normalized.length; i++) {
    const char = normalized[i];

    if (inQuotes) {
      if (char === '"') {
        if (normalized[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }
  // Flush the last field/row if the file doesn't end with a newline.
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => !(r.length === 1 && r[0] === ''));
}

function coerceField(fieldName: string, rawValue: string): string | number | boolean | undefined {
  const trimmed = rawValue.trim();
  if (trimmed === '') return;
  if (NUMBER_FIELDS.has(fieldName)) {
    const n = Number(trimmed);
    if (Number.isNaN(n)) {
      throw new DataValidationError(`Field "${fieldName}" has non-numeric value "${rawValue}".`);
    }
    return n;
  }
  if (BOOLEAN_FIELDS.has(fieldName)) {
    if (trimmed === 'true') return true;
    if (trimmed === 'false') return false;
    throw new DataValidationError(`Field "${fieldName}" must be "true"/"false"/empty, got "${rawValue}".`);
  }
  return trimmed;
}

/**
 * Parse `kosakata_lesson_N.csv` text (schema per README section 2) into
 * typed, validated entries. Takes a string, not a file path — the host
 * app reads the file (Node `fs`, `fetch`, IndexedDB blob, etc.) and hands
 * the text over, keeping this module environment-agnostic.
 *
 * @throws {DataValidationError} on a missing required field, a duplicate
 *   `id`, or a malformed number/boolean field.
 */
export function loadKosakataFromCsv(csvText: string): KosakataEntry[] {
  const rows = parseCsvRows(csvText);
  if (rows.length === 0) {
    throw new DataValidationError('CSV has no rows (not even a header).');
  }

  const header = rows[0] as string[];
  for (const required of REQUIRED_KOSAKATA_FIELDS) {
    if (!header.includes(required)) {
      throw new DataValidationError(`CSV header is missing required column "${required}".`);
    }
  }

  const seenIds = new Set<string>();
  const entries: KosakataEntry[] = [];

  for (let r = 1; r < rows.length; r++) {
    const rawRow = rows[r] as string[];
    const record: Record<string, string | number | boolean | undefined> = {};
    header.forEach((fieldName, col) => {
      record[fieldName] = coerceField(fieldName, rawRow[col] ?? '');
    });

    for (const required of REQUIRED_KOSAKATA_FIELDS) {
      if (record[required] === undefined) {
        throw new DataValidationError(`Row ${r + 1}: required field "${required}" is empty.`);
      }
    }
    const id = record.id as string;
    if (seenIds.has(id)) {
      throw new DataValidationError(`Duplicate kosakata id "${id}" (row ${r + 1}).`);
    }
    seenIds.add(id);

    entries.push(record as unknown as KosakataEntry);
  }

  return entries;
}

/**
 * Parse `pola_lesson_N.json` text (schema per README section 3) and
 * cross-check internal consistency: every slot a variant's `structure`
 * references must be declared in that pola's `slots` map, and every
 * `conditional` path must point at a slot used in the same structure.
 * Plain JSON.parse would accept a pola that fails these checks and only
 * blow up later, mid-generation — this catches it at load time instead.
 *
 * @throws {DataValidationError} on malformed JSON or a cross-reference
 *   failure described above.
 */
export function loadPolaFromJson(jsonText: string): PolaEntry[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch (err) {
    throw new DataValidationError(`Invalid JSON: ${(err as Error).message}`);
  }
  if (!Array.isArray(parsed)) {
    throw new DataValidationError('pola JSON root must be an array of pola entries.');
  }

  const entries = parsed as PolaEntry[];
  for (const pola of entries) {
    for (const [variantName, variant] of Object.entries(pola.variants ?? {})) {
      const usedSlots = slotsUsedIn(variant.structure);
      for (const slotName of usedSlots) {
        if (!pola.slots?.[slotName]) {
          throw new DataValidationError(
            `Pola ${pola.id} ("${pola.topic}"), variant "${variantName}" references ` +
              `slot "${slotName}", which isn't declared under "slots".`,
          );
        }
      }
      for (const token of variant.structure) {
        if ('particle' in token && token.conditional) {
          const [slotName] = token.conditional.split('.');
          if (!(slotName && usedSlots.includes(slotName))) {
            throw new DataValidationError(
              `Pola ${pola.id} ("${pola.topic}"), variant "${variantName}" has a ` +
                `conditional "${token.conditional}" referring to a slot not used in ` +
                `this variant's own structure.`,
            );
          }
        }
      }
    }
  }

  return entries;
}
