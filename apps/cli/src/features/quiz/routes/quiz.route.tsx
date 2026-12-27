import { useRouteParams } from '@japanize/router';
import { useEffect } from 'react';
import type { CliRoute } from '../../../router/types';
import { retryQuestions } from '../../../shared/lib/quiz';
import { useServices } from '../../../shell/services';
import { Quiz } from '../screens/Quiz';

function QuizRoute() {
  const { sessions, progress, handleQuizFinish, setScreen, startQuiz, ctx, audio, paletteOpen, setQuizActive } = useServices();
  const session = sessions.quiz(useRouteParams('quiz')?.session);
  useEffect(() => {
    if (!session) setScreen('dashboard');
  }, [session, setScreen]);
  if (!session) return null;
  return (
    <Quiz
      key={session.id}
      questions={session.questions}
      config={session.config}
      stats={progress.stats}
      onFinish={handleQuizFinish}
      onExit={() => setScreen('dashboard')}
      onRetry={(wrong) => startQuiz(session.config, retryQuestions(wrong, session.config))}
      ctx={ctx}
      audio={audio}
      paletteOpen={paletteOpen}
      onActiveChange={setQuizActive}
    />
  );
}

export const quizRoute: CliRoute = { meta: { keys: 'screen', header: 'compact', ownsArrows: true }, Component: QuizRoute };
