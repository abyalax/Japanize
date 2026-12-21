import type { QuizState } from '@japanize/hooks';
import { useInput } from 'ink';
import type { SummaryChoice } from '../../components/quiz';

interface UseQuizKeyboardProps {
  quiz: QuizState;
  commandpaletteOpen: boolean;
  summaryChoice: SummaryChoice;
  setSummaryChoice: React.Dispatch<React.SetStateAction<SummaryChoice>>;
  setCommandpaletteOpen: React.Dispatch<React.SetStateAction<boolean>>;
  onExit: () => void;
  onRetry: (questions: QuizState['wrongQuestions']) => void;
}

export function useQuizKeyboard({
  quiz,
  commandpaletteOpen,
  summaryChoice,
  setSummaryChoice,
  setCommandpaletteOpen,
  onExit,
  onRetry,
}: UseQuizKeyboardProps): void {
  useInput(
    (input, key) => {
      if (commandpaletteOpen) return;

      if (!quiz.finished) {
        if (key.escape) quiz.stop();

        if (input === '/' || input === ':') {
          setCommandpaletteOpen(true);
          return;
        }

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
