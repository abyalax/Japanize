import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { allExamples, loadGrammarFromJson } from '../src/index.js';

/** Pola bawaan dari `data/grammar.json` (repo root), dimuat lewat loader yang sama dengan CLI. */
export const DATA_GRAMMAR = resolve(import.meta.dirname, '../../../data/grammar.json');

export const GRAMMAR = loadGrammarFromJson(readFileSync(DATA_GRAMMAR, 'utf-8'));

/** Contoh bawaan berdasarkan id; gagal jelas jika tidak ada. */
export const example = (id: string) => {
  const e = allExamples(GRAMMAR).find((e) => e.id === id);
  assert.ok(e, `Example ${id} not found`);
  return e;
};
