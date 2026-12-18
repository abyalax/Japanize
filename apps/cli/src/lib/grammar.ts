/**
 * Jembatan CLI <-> Grammar Engine: seed pola ke SQLite, parsing argumen command,
 * pencatatan jawaban, dan sambungan opsional ke kana.canonJa (P1.2).
 */

import { grammar, kana } from '@japanize/core';
import { type DB, getGrammarPatterns, recordGrammarAttempt, seedGrammar } from '@japanize/database';
import type { GrammarPattern } from '@japanize/shared';

export interface GrammarParams {
  /** batasi ke satu pola */
  patternId?: string;
  /** jumlah soal (default 10; 0 = semua) */
  count?: number;
  direction?: grammar.TranslationDirection;
  /** Use cooked mode for IME support */
  useCookedMode?: boolean;
}

const cache = new WeakMap<DB, GrammarPattern[]>();

/** Sinkronkan seed ke SQLite (idempotent) lalu baca pola dari database. */
export function loadGrammar(db: DB): GrammarPattern[] {
  let patterns = cache.get(db);
  if (!patterns) {
    seedGrammar(db, grammar.GRAMMAR_SEED);
    patterns = getGrammarPatterns(db);
    cache.set(db, patterns);
  }
  return patterns;
}

/**
 * Argumen command grammar: `[id-pola|all] [jumlah]`, urutan bebas. Angka = jumlah soal.
 * Melempar Error (pesan Indonesia) bila id pola tidak dikenal.
 */
export function parseGrammarArgs(args: string[], patterns: readonly GrammarPattern[]): GrammarParams {
  const params: GrammarParams = {};
  for (const raw of args) {
    const arg = raw.trim();
    if (!arg || arg === 'all' || arg === 'semua') continue;
    if (arg === '--cooked' || arg === '--ime') {
      params.useCookedMode = true;
      continue;
    }
    if (/^\d+$/.test(arg)) {
      params.count = Number(arg);
      continue;
    }
    if (!grammar.findPattern(patterns, arg)) {
      const close = patterns.find((p) => p.id.startsWith(arg));
      throw new Error(`Pola '${arg}' tidak ditemukan.${close ? ` Maksud kamu ${close.id}?` : ' Lihat daftar dengan /patterns.'}`);
    }
    params.patternId = arg;
  }
  return params;
}

/**
 * Normalisasi Jepang tambahan untuk translation id-ja. Memakai kana.canonJa (lipat hiragana/katakana,
 * romaji -> kana) begitu P1.2 diimplementasi; selama masih stub (melempar), engine grammar jatuh
 * ke normalisasi dasarnya sendiri (`grammar.canonSentence`).
 */
let resolvedCanon: grammar.Canon | undefined | null = null;
export function japaneseCanon(): grammar.Canon | undefined {
  if (resolvedCanon !== null) return resolvedCanon;
  try {
    kana.canonJa('あ', { romaji: true });
    resolvedCanon = (text) => kana.canonJa(text, { romaji: true });
  } catch {
    resolvedCanon = undefined;
  }
  return resolvedCanon;
}

/** Simpan satu jawaban ke statistik pola + log kesalahan (P2.4.1). */
export function persistAttempt(db: DB, attempt: grammar.GrammarAttempt): void {
  recordGrammarAttempt(db, {
    patternId: attempt.patternId,
    exampleId: attempt.example.id,
    exercise: attempt.exercise,
    verdict: attempt.grade.verdict,
    mistakeKind: attempt.grade.mistakeKind,
    givenText: attempt.grade.given,
    expectedText: attempt.grade.expected,
    at: new Date(attempt.at),
  });
}
