import type { GrammarExample, GrammarExerciseKind, GrammarMistakeKind, Verdict } from '@japanize/shared';

/** Hasil penilaian satu jawaban latihan grammar (builder maupun translation). */
export interface GrammarGrade {
  verdict: Verdict;
  /** jenis kesalahan; hanya terisi bila verdict != "correct" */
  mistakeKind?: GrammarMistakeKind;
  /** umpan balik singkat (Indonesia) */
  message: string;
  /** jawaban kunci untuk ditampilkan */
  expected: string;
  /** jawaban pengguna, dalam bentuk teks */
  given: string;
}

export const isCorrect = (grade: GrammarGrade): boolean => grade.verdict === 'correct';

/** Nilai untuk soal yang dilewati. */
export function skippedGrade(expected: string): GrammarGrade {
  return { verdict: 'skipped', mistakeKind: 'skipped', message: 'Dilewati.', expected, given: '' };
}

/** Satu soal yang sudah dijawab/dilewati dalam sebuah sesi. */
export interface GrammarAttempt {
  example: GrammarExample;
  patternId: string;
  exercise: GrammarExerciseKind;
  grade: GrammarGrade;
  at: string; // ISO timestamp
}

export type Rng = () => number;

/** Fisher-Yates; `rng` bisa diganti (mis. di test) agar hasil deterministik. */
export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
