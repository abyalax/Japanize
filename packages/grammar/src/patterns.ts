/**
 * Utilitas pola grammar: pencarian, pencocokan signature, dan validasi struktur
 * data (dipakai oleh test seed supaya data baru yang salah ketik langsung ketahuan).
 */
import type { GrammarExample, GrammarPattern } from '@japanize/shared';
import { type Canon, canonSentence } from './text.js';

export function findPattern(patterns: readonly GrammarPattern[], id: string): GrammarPattern | undefined {
  return patterns.find((p) => p.id === id);
}

export function allExamples(patterns: readonly GrammarPattern[]): GrammarExample[] {
  return patterns.flatMap((p) => p.examples);
}

/** Heuristik: apakah `sentence` memakai pola ini? Hanya untuk umpan balik, bukan penilaian benar/salah. */
export function matchesPattern(pattern: GrammarPattern, sentence: string, canon: Canon = canonSentence): boolean {
  try {
    return new RegExp(pattern.signature, 'u').test(canon(sentence));
  } catch {
    return false;
  }
}

function sameMultiset(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  const sorted = (x: readonly string[]) => [...x].sort((a, b) => a.localeCompare(b)).join('\u0000');
  return sorted(a) === sorted(b);
}

/** Maksimum potongan per kalimat — label potongan di UI memakai angka 1-9. */
export const MAX_TOKENS = 9;

/** Kembalikan daftar masalah struktur (kosong = valid). */
export function validatePattern(pattern: GrammarPattern): string[] {
  const problems: string[] = [];
  const where = (e: GrammarExample) => `${pattern.id} / ${e.id}`;
  if (!/^[a-z0-9-]+$/.test(pattern.id)) problems.push(`${pattern.id}: id harus slug (a-z, 0-9, -)`);
  if (pattern.examples.length === 0) problems.push(`${pattern.id}: belum ada contoh`);
  try {
    new RegExp(pattern.signature, 'u');
  } catch {
    problems.push(`${pattern.id}: signature bukan regex valid`);
  }

  const seen = new Set<string>();
  for (const e of pattern.examples) {
    if (seen.has(e.id)) problems.push(`${where(e)}: id ganda`);
    seen.add(e.id);
    if (e.patternId !== pattern.id) problems.push(`${where(e)}: patternId tidak cocok`);
    if (!e.id.startsWith(`${pattern.id}#`)) problems.push(`${where(e)}: id harus diawali "${pattern.id}#"`);
    if (e.tokens.length < 2) problems.push(`${where(e)}: minimal 2 potongan`);
    if (e.tokens.length > MAX_TOKENS) problems.push(`${where(e)}: maksimal ${MAX_TOKENS} potongan`);
    if (canonSentence(e.tokens.join('')) !== canonSentence(e.ja)) {
      problems.push(`${where(e)}: tokens digabung (${e.tokens.join('')}) != ja (${e.ja})`);
    }
    for (const order of e.acceptOrders ?? []) {
      if (!sameMultiset(order, e.tokens)) problems.push(`${where(e)}: acceptOrders bukan permutasi dari tokens`);
    }
    if (!matchesPattern(pattern, e.ja)) problems.push(`${where(e)}: ja tidak cocok dengan signature pola`);
    for (const alt of e.jaAnswers ?? []) {
      if (!matchesPattern(pattern, alt)) problems.push(`${where(e)}: jaAnswers "${alt}" tidak cocok dengan signature`);
    }
  }
  return problems;
}
