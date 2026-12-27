/**
 * Penghubung layar sesi -> LearnHost. Tiap fungsi hanya melapor bila sesi yang berakhir memang tertaut ke
 * unit track yang sesuai, sehingga sesi biasa (/quiz, /build, ... yang diketik sendiri) tidak pernah tercatat.
 */
import type { QuizRun } from '@japanize/core';
import type { GrammarAttempt } from '@japanize/grammar';
import type { PolaExercise, PolaGrade } from '../../shared/lib/pola.js';
import type { LearnHost } from './host.js';
import { grammarUnitResult, quizUnitResult, sentencesUnitResult } from './results.js';

const nowIso = (): string => new Date().toISOString();

export function reportQuiz(host: LearnHost, run: QuizRun): boolean {
  return host.link?.ref.track === 'lesson' && host.report((ref) => quizUnitResult(ref, run, nowIso()));
}

export function reportGrammar(host: LearnHost, attempts: readonly GrammarAttempt[]): boolean {
  return host.link?.ref.track === 'grammar' && host.report((ref) => grammarUnitResult(ref, attempts, nowIso()));
}

export function reportSentences(host: LearnHost, exercises: readonly PolaExercise[], grades: readonly PolaGrade[]): boolean {
  return host.link?.ref.track === 'sentences' && host.report((ref) => sentencesUnitResult(ref, exercises, grades, nowIso()));
}
