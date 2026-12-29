import type { Question } from '@japanize/core';
import { useQuiz } from '@japanize/hooks';
import { formatLessons } from '@japanize/shared';
import { useState } from 'react';
import { SessionGuard } from '@/components/SessionGuard';
import { useJapaneseSpeech } from '@/lib/speech';
import type { QuizData } from '../hooks/useQuizData';
import { useSaveSession } from '../hooks/useSaveSession';
import { QuestionCard } from './QuestionCard';
import { QuizResult } from './QuizResult';
import { QuizStatus } from './QuizStatus';

export interface QuizSessionProps {
  data: QuizData;
  /** label pengganti nama pelajaran */
  category?: string;
  questions: readonly Question[];
  onAgain: () => void;
  onRetryMissed: (questions: Question[]) => void;
  onHome: () => void;
}

/** Satu putaran quiz: soal demi soal, lalu hasil. */
export function QuizSession({ data, category, questions, onAgain, onRetryMissed, onHome }: QuizSessionProps) {
  const { config, settings, stats } = data;
  const { save, failed } = useSaveSession(stats);
  const quiz = useQuiz({ questions, config, stats, onFinish: save });
  const speech = useJapaneseSpeech();
  // engine langsung maju setelah dijawab; soal yang dijawab tetap tampil sampai "Next"
  const [shown, setShown] = useState(0);
  const [answered, setAnswered] = useState(false);
  const question = questions[shown];
  const showRomaji = !settings.hideRomaji;

  if (quiz.finished && !answered && quiz.summary) {
    return (
      <QuizResult
        summary={quiz.summary}
        results={quiz.results}
        showRomaji={showRomaji}
        saveFailed={failed}
        onAgain={onAgain}
        onRetryMissed={() => onRetryMissed(quiz.wrongQuestions)}
        onHome={onHome}
      />
    );
  }
  if (!question) return null;

  return (
    <div className="space-y-6">
      <QuizStatus
        category={category ?? (config.lessons === null ? 'All lessons' : `Lesson ${formatLessons(config.lessons)}`)}
        streak={quiz.streak}
        score={quiz.points}
        position={shown + 1}
        total={quiz.total}
      />
      <QuestionCard
        key={shown}
        mode={config.mode}
        question={question}
        result={quiz.results[shown]}
        showRomaji={showRomaji}
        onHint={config.hints ? quiz.requestHint : null}
        speak={settings.audio ? speech : null}
        last={shown + 1 === quiz.total}
        onChoose={(position) => {
          setAnswered(true);
          quiz.submitChoice(position);
        }}
        onSubmit={(text) => {
          setAnswered(true);
          quiz.submit(text);
        }}
        onSkip={() => {
          setAnswered(true);
          quiz.skip();
        }}
        // flashcard dinilai sendiri, jadi langsung ke kartu berikutnya
        onGrade={(ok) => {
          quiz.grade(ok);
          setShown(shown + 1);
        }}
        onNext={() => {
          setAnswered(false);
          setShown(shown + 1);
        }}
        onExit={onHome}
      />
      <SessionGuard active={!quiz.finished} />
    </div>
  );
}
