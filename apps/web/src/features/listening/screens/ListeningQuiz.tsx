import type { LISTENING_TEXT } from '@japanize/i18n';
import { score, type Track } from '@japanize/listening';
import { useState } from 'react';
import { Card } from '@/components/Card';
import { PillGroup } from '@/components/PillGroup';
import { cn } from '@/lib/utils';

export function ListeningQuiz({ track, text }: { track: Track; text: (typeof LISTENING_TEXT)['en'] }) {
  const questions = track.questions ?? [];
  const [answers, setAnswers] = useState<(boolean | undefined)[]>([]);
  const result = score(questions, answers);
  const options = [
    { value: 'o', label: `○ ${text.isTrue}` },
    { value: 'x', label: `× ${text.isFalse}` },
  ];

  return (
    <Card>
      <h3 className="text-sm font-bold text-primary">
        {text.questions} · {String(track.number).padStart(3, '0')}
      </h3>
      <ol className="space-y-3">
        {questions.map((q, i) => {
          const answer = answers[i];
          const right = answer === q.answer;
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: the question list never reorders
            <li key={i} className="surface-soft space-y-3 rounded-xl p-4">
              <p lang="ja" className="font-jp text-sm">
                {i + 1}. {q.text}
              </p>
              <PillGroup
                label={`${text.questions} ${i + 1}`}
                value={answer === undefined ? '' : answer ? 'o' : 'x'}
                // the first answer is final
                options={options.map((o) => ({ ...o, disabled: answer !== undefined }))}
                onChange={(value) => {
                  const next = [...answers];
                  next[i] = value === 'o';
                  setAnswers(next);
                }}
              />
              {answer !== undefined && (
                <p role="status" className={cn('text-xs font-semibold', right ? 'text-success' : 'text-error')}>
                  {right ? text.correct : `${text.incorrect}: ${q.answer ? '○' : '×'}`}
                </p>
              )}
            </li>
          );
        })}
      </ol>
      {result.answered === result.total && (
        <p className="text-sm font-bold text-primary">
          {text.score} {result.correct}/{result.total}
        </p>
      )}
    </Card>
  );
}
