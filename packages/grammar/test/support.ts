import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadGrammarFromJson } from '../src/index.js';

/** Pola bawaan dari `data/grammar.json` (repo root), dimuat lewat loader yang sama dengan CLI. */
export const DATA_GRAMMAR = resolve(import.meta.dirname, '../../../data/grammar.json');

export const GRAMMAR = loadGrammarFromJson(readFileSync(DATA_GRAMMAR, 'utf-8'));
