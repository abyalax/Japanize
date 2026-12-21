import type { QuizState } from '@japanize/hooks';
import { useEffect } from 'react';
import type { QuizScreenProps } from '../../screens/Quiz';

export function useQuizControls(
  quiz: QuizState,
  ctx: QuizScreenProps['ctx'],
  setNotice: React.Dispatch<React.SetStateAction<{ position: number; text: string } | null>>,
): void {
  useEffect(() => {
    ctx.quiz.current = {
      hint: () => {
        const hint = quiz.requestHint();

        setNotice({
          position: quiz.position,
          text: hint ? `Hint: ${hint}` : 'Hint tidak tersedia untuk soal ini atau fitur hint dimatikan.',
        });

        return hint;
      },
      skip: () => quiz.skip(),
      stop: () => quiz.stop(),
      pause: () => quiz.pause(),
      resume: () => quiz.resume(),
      isQuizActive: () => !quiz.finished,
      isPaused: () => quiz.isPaused(),
    };
  }, [quiz, ctx.quiz, setNotice]);
}
