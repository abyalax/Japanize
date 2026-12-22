/**
 * Translation exercise (P2.3): terjemahkan kalimat contoh Indonesia -> Jepang atau sebaliknya.
 *
 * Penilaian: sama persis setelah normalisasi = correct; selisih kecil (typo) = close;
 * selain itu wrong. Untuk Indonesia -> Jepang, `matchesPattern` hanya membedakan jenis
 * kesalahan ("pola sudah dipakai tapi kalimat beda" vs "pola belum dipakai"), tidak pernah
 * meluluskan jawaban.
 */
import type { GrammarExample, GrammarPattern } from '@japanize/shared';
import { canonId, editDistance } from '@japanize/shared';
import { matchesPattern } from './patterns.js';
import { type Canon, canonSentence, typoTolerance, unique } from './text.js';
import { type GrammarGrade, skippedGrade } from './types.js';

export type TranslationDirection = 'id-ja' | 'ja-id';

export interface TranslationExercise {
  example: GrammarExample;
  direction: TranslationDirection;
  /** kalimat yang ditampilkan (Indonesia untuk id-ja, Jepang untuk ja-id) */
  prompt: string;
  /** semua jawaban yang diterima; elemen pertama = jawaban kunci utama */
  accepted: string[];
}

export interface TranslationOptions {
  /**
   * Normalisasi Jepang tambahan, dijalankan SETELAH `canonSentence` (spasi/tanda baca sudah
   * hilang). Sambungkan ke `kana.canonJa` bila sudah ada (P1.2): lipat hiragana/katakana, romaji -> kana.
   */
  canon?: Canon;
  /** toleransi typo -> "close" (default true) */
  typo?: boolean;
  /** pola contoh ini, untuk membedakan jenis kesalahan di id-ja */
  pattern?: GrammarPattern;
}

export function createTranslationExercise(example: GrammarExample, direction: TranslationDirection): TranslationExercise {
  return direction === 'id-ja'
    ? {
        example,
        direction,
        prompt: example.idn,
        accepted: unique([example.ja, ...(example.jaAnswers ?? [])]),
      }
    : {
        example,
        direction,
        prompt: example.ja.replace(/[\s\u3000]/g, ''),
        accepted: unique([example.idn, ...(example.idAnswers ?? [])]),
      };
}

export function judgeTranslation(exercise: TranslationExercise, input: string, opts: TranslationOptions = {}): GrammarGrade {
  const { accepted, direction } = exercise;
  const expected = direction === 'id-ja' ? accepted[0].replace(/[\s\u3000]/g, '') : accepted[0];
  const raw = input.trim();
  if (!raw) {
    return skippedGrade(expected);
  }

  const extra = opts.canon;
  const canon: Canon = direction === 'id-ja' ? (extra ? (s) => extra(canonSentence(s)) : canonSentence) : canonId;
  const got = canon(raw);
  const targets = accepted.map((a) => canon(a));

  const hit = targets.indexOf(got);
  if (hit >= 0) {
    return {
      verdict: 'correct',
      message: hit > 0 ? `Benar! Jawaban kunci: ${expected}` : 'Benar!',
      expected,
      given: raw,
    };
  }

  if (opts.typo !== false) {
    const nearest = targets.map((t) => ({ t, d: editDistance(got, t) })).sort((a, b) => a.d - b.d)[0];
    if (nearest && nearest.d <= typoTolerance(nearest.t.length, direction === 'id-ja' ? 'ja' : 'latin')) {
      // romaji: は/へ/を ditulis ha/he/wo (bukan wa/e/o) — salah umum yang bukan sekadar typo
      const romajiTip = direction === 'id-ja' && /[a-z]/i.test(raw);
      return {
        verdict: 'close',
        mistakeKind: 'typo',
        message: romajiTip
          ? 'Hampir benar — periksa ejaan. Tips romaji: partikel は = ha, へ = he, を = wo.'
          : 'Hampir benar — periksa ejaan.',
        expected,
        given: raw,
      };
    }
  }

  const { pattern } = opts;
  if (direction === 'id-ja' && pattern && !matchesPattern(pattern, raw, canon)) {
    return {
      verdict: 'wrong',
      mistakeKind: 'pattern',
      message: `Belum memakai pola ${pattern.title} (${pattern.formula}).`,
      expected,
      given: raw,
    };
  }
  return {
    verdict: 'wrong',
    mistakeKind: 'vocabulary',
    message:
      direction === 'id-ja' && pattern
        ? `Pola ${pattern.title} sudah dipakai, tetapi kata/kalimatnya belum sesuai.`
        : 'Terjemahan belum sesuai.',
    expected,
    given: raw,
  };
}
