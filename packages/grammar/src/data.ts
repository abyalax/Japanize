/**
 * Loader pola grammar dari JSON (`data/grammar.json`). Sama seperti `loadPolaFromJson` di
 * @japanize/sentences: menerima TEKS, bukan path, dan melempar error yang bisa dibaca manusia.
 *
 * Contoh tidak menulis `id`/`patternId` sendiri: keduanya dibuat dari posisi, persis seperti seed
 * lama (`${patternId}#${n}`), supaya id contoh dan statistik yang sudah tersimpan tetap sama.
 */
import type { GrammarExample, GrammarLevel, GrammarPattern } from '@japanize/shared';
import { GrammarDataError } from './errors.js';
import { validatePattern } from './patterns.js';

const LEVELS: readonly GrammarLevel[] = ['N5', 'N4', 'N3', 'N2', 'N1'];

interface Json {
  [key: string]: string | number | boolean | null | Json[] | Json;
}

const isObject = (value: unknown): value is Json => typeof value === 'object' && value !== null && !Array.isArray(value);
const isStringArray = (value: unknown): value is string[] => Array.isArray(value) && value.every((v) => typeof v === 'string');

function requireString(obj: Json, key: string, where: string): string {
  const value = obj[key];
  if (typeof value !== 'string') throw new GrammarDataError(`${where}: field "${key}" harus berupa teks.`);
  return value;
}

function parseExample(raw: unknown, patternId: string, index: number): Omit<GrammarExample, 'id' | 'patternId'> {
  const where = `${patternId} / contoh ${index + 1}`;
  if (!isObject(raw)) throw new GrammarDataError(`${where}: harus berupa objek.`);
  if ('id' in raw || 'patternId' in raw) {
    throw new GrammarDataError(`${where}: field "id"/"patternId" tidak ditulis di data; dibuat otomatis dari urutan.`);
  }
  if (!isStringArray(raw.tokens)) throw new GrammarDataError(`${where}: field "tokens" harus daftar teks.`);

  const example: Omit<GrammarExample, 'id' | 'patternId'> = {
    ja: requireString(raw, 'ja', where),
    idn: requireString(raw, 'idn', where),
    tokens: raw.tokens,
  };
  if (raw.acceptOrders !== undefined) {
    if (!Array.isArray(raw.acceptOrders) || !raw.acceptOrders.every(isStringArray)) {
      throw new GrammarDataError(`${where}: "acceptOrders" harus daftar urutan (daftar teks).`);
    }
    example.acceptOrders = raw.acceptOrders as unknown as string[][];
  }
  if (raw.jaAnswers !== undefined) {
    if (!isStringArray(raw.jaAnswers)) throw new GrammarDataError(`${where}: "jaAnswers" harus daftar teks.`);
    example.jaAnswers = raw.jaAnswers;
  }
  if (raw.idAnswers !== undefined) {
    if (!isStringArray(raw.idAnswers)) throw new GrammarDataError(`${where}: "idAnswers" harus daftar teks.`);
    example.idAnswers = raw.idAnswers;
  }
  return example;
}

function parsePattern(raw: unknown, index: number): GrammarPattern {
  if (!isObject(raw)) throw new GrammarDataError(`Pola ke-${index + 1}: harus berupa objek.`);
  const id = requireString(raw, 'id', `Pola ke-${index + 1}`);
  const where = `Pola "${id}"`;
  const level = raw.level;
  if (typeof level !== 'string' || !LEVELS.includes(level as GrammarLevel)) {
    throw new GrammarDataError(`${where}: "level" harus salah satu dari ${LEVELS.join(', ')}.`);
  }
  if (!Array.isArray(raw.examples)) throw new GrammarDataError(`${where}: "examples" harus berupa daftar.`);

  return {
    id,
    title: requireString(raw, 'title', where),
    formula: requireString(raw, 'formula', where),
    level: level as GrammarLevel,
    explanation: requireString(raw, 'explanation', where),
    signature: requireString(raw, 'signature', where),
    examples: raw.examples.map((ex: unknown, i: number): GrammarExample => {
      const parsed = parseExample(ex, id, i);
      return { ...parsed, id: `${id}#${i + 1}`, patternId: id };
    }),
  };
}

/**
 * Parse `grammar.json` (array pola) dan periksa konsistensinya: id pola unik, lalu setiap pola lolos
 * `validatePattern` (struktur token, signature, acceptOrders). Melempar `GrammarDataError` dengan
 * semua masalah sekaligus, supaya satu kali perbaikan data cukup.
 */
export function loadGrammarFromJson(jsonText: string): GrammarPattern[] {
  let raw: unknown;
  try {
    raw = JSON.parse(jsonText);
  } catch (err) {
    throw new GrammarDataError(`grammar.json tidak bisa dibaca sebagai JSON: ${(err as Error).message}`);
  }
  if (!Array.isArray(raw)) throw new GrammarDataError('grammar.json harus berupa array pola.');

  const patterns = raw.map((r, i) => parsePattern(r, i));

  const seen = new Set<string>();
  const problems: string[] = [];
  for (const pattern of patterns) {
    if (seen.has(pattern.id)) problems.push(`id pola ganda: ${pattern.id}`);
    seen.add(pattern.id);
    problems.push(...validatePattern(pattern));
  }
  if (problems.length > 0) throw new GrammarDataError(`grammar.json tidak valid:\n- ${problems.join('\n- ')}`);
  return patterns;
}
