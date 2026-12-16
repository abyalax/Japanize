/**
 * Pemilihan soal & ringkasan sesi latihan grammar (dipakai builder dan translation).
 */
import type { GrammarExample, GrammarPattern } from '@japanize/shared';
import { type GrammarAttempt, type Rng, shuffle } from './types.js';

export const DEFAULT_SESSION_SIZE = 10;

export interface PickOptions {
  /** batasi ke satu pola; kosong = semua pola */
  patternId?: string;
  /** jumlah soal; 0 = semua contoh yang cocok */
  count?: number;
  shuffle?: boolean;
  rng?: Rng;
}

/** Pilih contoh untuk satu sesi. */
export function pickExamples(patterns: readonly GrammarPattern[], opts: PickOptions = {}): GrammarExample[] {
  const pool = patterns.filter((p) => !opts.patternId || p.id === opts.patternId).flatMap((p) => p.examples);
  const ordered = opts.shuffle === false ? pool : shuffle(pool, opts.rng);
  const count = opts.count ?? DEFAULT_SESSION_SIZE;
  return count > 0 ? ordered.slice(0, count) : ordered;
}

export interface GrammarSessionSummary {
  total: number;
  correct: number;
  close: number;
  wrong: number;
  skipped: number;
  /** 0..100, hanya "correct" yang dihitung */
  accuracy: number;
  /** id pola yang pernah salah/lewat/hampir benar di sesi ini, urut kemunculan */
  weakPatternIds: string[];
}

export function summarizeSession(attempts: readonly GrammarAttempt[]): GrammarSessionSummary {
  const count = (v: string) => attempts.filter((a) => a.grade.verdict === v).length;
  const correct = count('correct');
  const weak: string[] = [];
  for (const a of attempts) {
    if (a.grade.verdict !== 'correct' && !weak.includes(a.patternId)) weak.push(a.patternId);
  }
  return {
    total: attempts.length,
    correct,
    close: count('close'),
    wrong: count('wrong'),
    skipped: count('skipped'),
    accuracy: attempts.length ? Math.round((correct / attempts.length) * 100) : 0,
    weakPatternIds: weak,
  };
}
