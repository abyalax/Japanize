import type { Question, QuizConfig } from '@japanize/core';
import type { QuizState } from '@japanize/hooks';

export { parseChoice } from '../../../lib/quiz';

export interface AnswerInputProps {
  question: Question;
  mode: QuizConfig['mode'];
  quiz: QuizState;
  notify: (text: string) => void;
}

export type InputProps = Pick<AnswerInputProps, 'question' | 'quiz' | 'notify'>;

export { QuizAnswerInput } from './QuizAnswerInput';
export { QuizChoiceInput } from './QuizChoiceInput';
export { QuizFlashInput } from './QuizFlashInput';
export { QuizPrompt } from './QuizPrompt';
export { QuizTypedInput } from './QuizTypedInput';
