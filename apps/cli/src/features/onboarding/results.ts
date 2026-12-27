/**
 * Pemetaan hasil sesi latihan -> UnitResult (P6.3.2). Murni: tidak menyentuh database; database
 * sudah dicatat oleh sesi masing-masing (word_stats, grammar_stats, quiz_sessions).
 */
import { type QuizRun, resultOk } from '@japanize/core';
import type { GrammarAttempt } from '@japanize/grammar';
import type { UnitRef, UnitResult, WeakItem } from '@japanize/onboarding';
import type { PolaExercise, PolaGrade } from '../../shared/lib/pola.js';

/** Kata lemah yang ditampilkan di layar hasil. */
export const MAX_WEAK_ITEMS = 8;

function uniqueWeak(items: WeakItem[]): WeakItem[] {
  const seen = new Set<string>();
  const out: WeakItem[] = [];
  for (const item of items) {
    if (!item.label || seen.has(item.label)) continue;
    seen.add(item.label);
    out.push(item);
    if (out.length >= MAX_WEAK_ITEMS) break;
  }
  return out;
}

/** Quiz kosakata: benar = jawaban yang dihitung OK (benar atau hampir benar), sama seperti akurasi ringkasan quiz. */
export function quizUnitResult(ref: UnitRef, run: QuizRun, at: string): UnitResult {
  const total = run.results.length;
  const correct = run.results.filter(resultOk).length;
  const weak = run.results
    .filter((r) => !resultOk(r))
    .map((r): WeakItem => {
      const card = r.question.cards[0];
      return card ? { label: card.ja, gloss: card.idn } : { label: r.question.prompt };
    });
  return { ref, total, correct, at, bestStreak: run.bestStreak, weak: uniqueWeak(weak) };
}

/** Latihan grammar (/build, /translate): hanya verdict "correct" yang dihitung benar, seperti ringkasan grammar. */
export function grammarUnitResult(ref: UnitRef, attempts: readonly GrammarAttempt[], at: string): UnitResult {
  const correct = attempts.filter((a) => a.grade.verdict === 'correct').length;
  const weak = attempts
    .filter((a) => a.grade.verdict !== 'correct')
    .map((a): WeakItem => ({ label: a.example.ja, gloss: a.example.idn }));
  return { ref, total: attempts.length, correct, at, weak: uniqueWeak(weak) };
}

/** Latihan kalimat (/kalimat): benar hanya bila jawabannya sah; dilewati dihitung tidak benar. */
export function sentencesUnitResult(
  ref: UnitRef,
  exercises: readonly PolaExercise[],
  grades: readonly PolaGrade[],
  at: string,
): UnitResult {
  const correct = grades.filter((g) => g.verdict === 'correct').length;
  const weak = grades
    .map((g, i): WeakItem | null => (g.verdict === 'correct' ? null : { label: g.expected, gloss: exercises[i]?.prompt }))
    .filter((w): w is WeakItem => w !== null);
  return { ref, total: grades.length, correct, at, bestStreak: bestStreakOf(grades), weak: uniqueWeak(weak) };
}

function bestStreakOf(grades: readonly PolaGrade[]): number {
  let best = 0;
  let run = 0;
  for (const g of grades) {
    run = g.verdict === 'correct' ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}
