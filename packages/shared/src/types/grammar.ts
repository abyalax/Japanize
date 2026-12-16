/**
 * Tipe domain Grammar Engine (P2). Dipakai lintas packages/core (logika),
 * packages/database (persistensi), packages/hooks, dan apps/cli.
 */

export type GrammarLevel = 'N5' | 'N4' | 'N3' | 'N2' | 'N1';

/** Satu kalimat contoh milik sebuah pola. Sumber bersama sentence builder & translation exercise. */
export interface GrammarExample {
  /** id stabil, format `${patternId}#${n}` */
  id: string;
  patternId: string;
  /** kalimat Jepang lengkap (boleh memakai tanda baca / spasi untuk tampilan) */
  ja: string;
  /** terjemahan Indonesia utama */
  idn: string;
  /**
   * Potongan kalimat untuk sentence builder, urutan kanonik. Partikel dipisah dari kata
   * supaya penempatan partikel ikut diuji. Syarat: `tokens.join("")` == `ja` tanpa tanda baca/spasi.
   */
  tokens: string[];
  /** Urutan alternatif yang juga benar (setiap urutan adalah permutasi dari `tokens`). */
  acceptOrders?: string[][];
  /** Variasi jawaban Jepang yang diterima di translation ID -> JA (mis. tanpa subjek, へ/に). */
  jaAnswers?: string[];
  /** Variasi terjemahan Indonesia yang diterima di translation JA -> ID. */
  idAnswers?: string[];
}

export interface GrammarPattern {
  /** slug stabil, mis. "n-wa-n-desu" */
  id: string;
  /** judul tampilan, mis. "N1 は N2 です" */
  title: string;
  /** rumus ringkas, mis. "N1 + は + N2 + です" */
  formula: string;
  level: GrammarLevel;
  /** penjelasan singkat (Indonesia) */
  explanation: string;
  /**
   * Regex (sebagai string) yang dicocokkan ke kalimat yang sudah dinormalisasi.
   * Heuristik untuk umpan balik ("pola sudah benar") — TIDAK pernah menentukan verdict "correct".
   */
  signature: string;
  examples: GrammarExample[];
}

export type GrammarExerciseKind = 'builder' | 'translate-id-ja' | 'translate-ja-id';

export const GRAMMAR_EXERCISE_LABEL: Record<GrammarExerciseKind, string> = {
  builder: 'susun kalimat',
  'translate-id-ja': 'Indonesia \u2192 Jepang',
  'translate-ja-id': 'Jepang \u2192 Indonesia',
};

/** Jenis kesalahan yang dicatat per pola (P2.4.1). */
export type GrammarMistakeKind =
  | 'order' // potongan benar, urutan salah
  | 'pattern' // jawaban tidak memakai pola yang diminta
  | 'vocabulary' // pola benar, kata berbeda/salah
  | 'typo' // hampir benar (selisih kecil)
  | 'skipped';

export interface GrammarMistake {
  id?: number;
  patternId: string;
  exampleId: string;
  exercise: GrammarExerciseKind;
  kind: GrammarMistakeKind;
  givenText: string;
  expectedText: string;
  /** ISO timestamp */
  at: string;
}

/** Statistik per pola (padanan WordStat untuk kosakata). */
export interface PatternStat {
  patternId: string;
  seen: number;
  correct: number;
  lastSeenAt: string | null;
}
