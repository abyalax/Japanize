import type { Question, QuizConfig } from '@japanize/core';
import type { QuizState } from '@japanize/hooks';

export { parseChoice } from '../../../../shared/lib/quiz';

/** A lone '/' or ':' keypress opens the shell palette, so it must not also land in the answer. */
export const isPaletteKey = (before: string, after: string): boolean =>
  after.length === before.length + 1 &&
  [...after].some((ch, i) => (ch === '/' || ch === ':') && after.slice(0, i) + after.slice(i + 1) === before);

export interface AnswerInputProps {
  question: Question;
  mode: QuizConfig['mode'];
  quiz: QuizState;
  notify: (text: string) => void;
  /** false while the shell palette has the keys */
  active: boolean;
}

export type InputProps = Pick<AnswerInputProps, 'question' | 'quiz' | 'notify' | 'active'>;

export { QuizAnswerInput } from './QuizAnswerInput';
export { QuizChoiceInput } from './QuizChoiceInput';
export { QuizFlashInput } from './QuizFlashInput';
export { QuizPrompt } from './QuizPrompt';
export { QuizTypedInput } from './QuizTypedInput';
