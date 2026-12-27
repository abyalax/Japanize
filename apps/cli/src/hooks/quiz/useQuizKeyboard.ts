import type { QuizState } from '@japanize/hooks';
import { useInput } from 'ink';
import type { SummaryChoice } from '../../components/quiz';

interface UseQuizKeyboardProps {
  quiz: QuizState;
  paletteOpen: boolean;
  summaryChoice: SummaryChoice;
  setSummaryChoice: React.Dispatch<React.SetStateAction<SummaryChoice>>;
  onExit: () => void;
  onRetry: (questions: QuizState['wrongQuestions']) => void;
}

export function useQuizKeyboard({
  quiz,
  paletteOpen,
  summaryChoice,
  setSummaryChoice,
  onExit,
  onRetry,
}: UseQuizKeyboardProps): void {
  useInput(
    (input, key) => {
      // '/' itself is handled by the shell, which owns the palette.
      if (paletteOpen) return;

      if (!quiz.finished) {
        if (key.escape) quiz.stop();
        return;
      }

      if (key.escape) return onExit();

      const canRetry = quiz.wrongQuestions.length > 0;
      const low = input.toLowerCase();

      if (!canRetry) {
        if (key.return || low === 'n') onExit();
        return;
      }

      if (key.leftArrow) setSummaryChoice('y');
      else if (key.rightArrow) setSummaryChoice('n');
      else if (low === 'y' || low === 'n') setSummaryChoice(low);
      else if (key.return) {
        if (summaryChoice === 'y') {
          onRetry(quiz.wrongQuestions);
        } else {
          onExit();
        }
      }
    },
    { isActive: true },
  );
}
