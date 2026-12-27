import type { QuizState } from '@japanize/hooks';
import { useEffect } from 'react';
import type { QuizScreenProps } from '../../screens/Quiz';

export function useQuizAudio(quiz: QuizState, audio: QuizScreenProps['audio']): void {
  useEffect(() => {
    if (!quiz.last) return;

    const { result } = quiz.last;

    audio.playSfx(result.verdict === 'wrong' || result.verdict === 'skipped' ? 'wrong' : 'correct');

    const card = result.question.cards[0];

    if (card) audio.speak(card);
  }, [quiz.last, audio]);
}
