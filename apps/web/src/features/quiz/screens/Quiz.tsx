import { type Question, shuffle } from '@japanize/core';
import { useRouteParams } from '@japanize/router';
import { useState } from 'react';
import { useLocation } from 'react-router';
import { EmptyState, ErrorState, LoadingRows } from '@/components/States';
import { useNavigator } from '@/lib/navigation';
import { QuizSession } from '../components/QuizSession';
import { useQuizData } from '../hooks/useQuizData';

/** Urutan soal dan pilihan diacak lagi, supaya latih ulang tidak dihafal dari posisi. */
function reshuffle(questions: readonly Question[]): Question[] {
  return shuffle(
    questions.map((question) => ({ ...question, choices: shuffle([...question.choices], Math.random) })),
    Math.random,
  );
}

export function Quiz() {
  // sesi baru (parameter atau entri history baru) selalu mulai dari nol
  const { key } = useLocation();
  return <QuizScreen key={key} />;
}

function QuizScreen() {
  const { lesson, count } = useRouteParams('quiz') ?? {};
  const query = useQuizData(lesson, count);
  const navigator = useNavigator();
  const [retry, setRetry] = useState<{ round: number; questions: Question[] } | null>(null);
  const home = () => navigator.go('dashboard');

  return (
    <div className="mx-auto max-w-md px-4 py-5">
      {query.status === 'loading' && <LoadingRows />}
      {query.status === 'error' && <ErrorState message="Your quiz could not be loaded." onRetry={query.retry} />}
      {query.status === 'ready' &&
        (query.data.questions.length === 0 ? (
          <EmptyState message="There are no questions for this selection." actionLabel="Back to home" onAction={home} />
        ) : (
          <QuizSession
            key={retry?.round ?? 0}
            data={query.data}
            questions={retry?.questions ?? query.data.questions}
            onAgain={() => navigator.go('quiz', { session: Date.now(), lesson, count })}
            onRetryMissed={(missed) => setRetry({ round: (retry?.round ?? 0) + 1, questions: reshuffle(missed) })}
            onHome={home}
          />
        ))}
    </div>
  );
}
