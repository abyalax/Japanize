import type { QuizState } from '@japanize/hooks';
import { Feedback, StreakBurst } from '.';

interface QuizFeedbackProps {
  quiz: QuizState;
}

export function QuizFeedback({ quiz }: QuizFeedbackProps): React.JSX.Element {
  return (
    <>
      {quiz.last && <Feedback last={quiz.last} />}
      {quiz.streak > 0 && <StreakBurst streak={quiz.streak} />}
    </>
  );
}
