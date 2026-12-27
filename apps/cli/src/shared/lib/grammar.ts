/**
 * Jembatan CLI <-> Grammar Engine: muat pola dari `grammar.json` (folder data), seed ke SQLite,
 * parsing argumen command, pencatatan jawaban, dan sambungan opsional ke kana.canonJa (P1.2).
 */

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { kana } from '@japanize/core';
import { type DB, getGrammarPatterns, recordGrammarAttempt, seedGrammar } from '@japanize/database';
import * as grammar from '@japanize/grammar';
import type { GrammarPattern } from '@japanize/shared';

/** Data pola bawaan repo; dipakai bila folder data pengguna tidak punya `grammar.json`. */
export const BUNDLED_GRAMMAR = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../../data/grammar.json');

export interface GrammarParams {
  /** batasi ke satu pola */
  patternId?: string;
  /** jumlah soal (default 10; 0 = semua) */
  count?: number;
  /** khusus /kalimat: hanya pola dengan field `lesson` ini */
  lesson?: number;
  direction?: grammar.TranslationDirection;
  /** Use cooked mode for IME support */
  useCookedMode?: boolean;
}

/** Berkas pola yang dipakai: `grammar.json` di folder data bila ada, selain itu bawaan repo. */
export function grammarFileFor(dataDir: string | null | undefined): string {
  if (dataDir) {
    const candidate = join(dataDir, 'grammar.json');
    if (existsSync(candidate)) return candidate;
  }
  return BUNDLED_GRAMMAR;
}

const fileCache = new Map<string, GrammarPattern[]>();

/** Baca dan validasi satu berkas grammar (hasil di-cache per path). Melempar grammar.GrammarDataError bila rusak. */
function readGrammarFile(file: string): GrammarPattern[] {
  let patterns = fileCache.get(file);
  if (!patterns) {
    patterns = grammar.loadGrammarFromJson(readFileSync(file, 'utf-8').replace(/^\uFEFF/, ''));
    fileCache.set(file, patterns);
  }
  return patterns;
}

/** Pola bawaan repo, dibaca sinkron saat registrasi command (mis. daftar subperintah /patterns). */
export function bundledGrammar(): GrammarPattern[] {
  return readGrammarFile(BUNDLED_GRAMMAR);
}

const seededFiles = new WeakMap<DB, Map<string, GrammarPattern[]>>();

/**
 * Sinkronkan pola dari berkas data ke SQLite (idempotent: seedGrammar hanya menulis bila isinya
 * berubah), lalu baca pola dari database. Hasil di-cache per (database, berkas).
 */
export function loadGrammar(db: DB, dataDir: string | null | undefined): GrammarPattern[] {
  const file = grammarFileFor(dataDir);
  let perFile = seededFiles.get(db);
  if (!perFile) {
    perFile = new Map();
    seededFiles.set(db, perFile);
  }
  let patterns = perFile.get(file);
  if (!patterns) {
    seedGrammar(db, readGrammarFile(file));
    patterns = getGrammarPatterns(db);
    perFile.set(file, patterns);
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
