import type { Question } from './types.js';

/** `answers[i]` belongs to `questions[i]`; `undefined` means not answered yet. */
export function score(questions: readonly Question[], answers: readonly (boolean | undefined)[]) {
  return {
    total: questions.length,
    answered: questions.filter((_, i) => answers[i] !== undefined).length,
    correct: questions.filter((q, i) => answers[i] === q.answer).length,
  };
}
