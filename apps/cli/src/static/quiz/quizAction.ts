import { judge, judgeChoice, type Question, type QuizConfig } from '@japanize/core';
import type { QuizInputMode } from './quizMode';
import type { Concrete } from './types';

/** Cari ketikan "hampir benar": hapus satu huruf dari jawaban yang diterima sampai judge() bilang close. */
function closeAttempt(q: Question, config: QuizConfig): string | null {
  for (const answer of q.answers) {
    for (let i = 0; i < answer.length; i++) {
      const candidate = answer.slice(0, i) + answer.slice(i + 1);
      if (candidate && judge(q, candidate, { typo: config.typo }).kind === 'close') return candidate;
    }
  }
  return null;
}

export function autoQuizActions(
  q: Question,
  mode: QuizInputMode,
  kind: Concrete,
  revealed: boolean,
  config: QuizConfig,
): string[] {
  if (kind === 'skip') return ['/skip'];
  if (mode === 'choice') {
    const want = kind === 'correct' ? 'correct' : 'wrong';
    const index = q.choices.findIndex((_, i) => judgeChoice(q, i).kind === want);
    return index >= 0 ? [String(index + 1)] : ['/skip'];
  }
  if (mode === 'flash') return [...(revealed ? [] : ['']), kind === 'correct' ? 'y' : 'n'];
  if (kind === 'correct') return [q.answers[0] ?? q.shown[0] ?? ''];
  if (kind === 'close') return [closeAttempt(q, config) ?? 'zzzz'];
  return ['zzzz'];
}
