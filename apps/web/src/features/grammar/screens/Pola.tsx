import { useRouteParams } from '@japanize/router';
import {
  buildPolaSession,
  type GeneratedSentence,
  judgePola,
  PolaError,
  type PolaExercise,
  type PolaGrade,
} from '@japanize/sentences';
import { useCallback, useState } from 'react';
import { useLocation } from 'react-router';
import { Card } from '@/components/Card';
import { ProgressBar } from '@/components/Practice';
import { QueryView } from '@/components/QueryView';
import { SessionFrame } from '@/components/SessionFrame';
import { SessionGuard } from '@/components/SessionGuard';
import { EmptyState } from '@/components/States';
import { useQuery } from '@/data/context';
import { useLearnReport } from '@/data/learnContext';
import type { Repositories } from '@/data/types';
import { useT, useWebUi } from '@/lib/i18n';
import { useNavigator } from '@/lib/navigation';
import { AnswerForm } from '../components/AnswerForm';
import { GrammarFeedback } from '../components/GrammarFeedback';
import { SessionSummary } from '../components/SessionSummary';
import { japaneseCanon } from '../hooks/useRecordAttempt';

/** "[subjek] は [predikat] です". Partikel bersyarat disembunyikan agar tidak membocorkan jawaban. */
function template({ tokens }: GeneratedSentence): string {
  return tokens
    .filter((token) => !token.conditional)
    .map((token) => (token.kind === 'slot' ? `[${token.slotName}]` : token.text))
    .filter(Boolean)
    .join(' ');
}

function PolaSessionView({ exercises, onAgain }: { exercises: readonly PolaExercise[]; onAgain: () => void }) {
  const ui = useWebUi();
  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState<PolaGrade | null>(null);
  const [results, setResults] = useState<PolaGrade[]>([]);
  const current = exercises[index];
  useLearnReport(results.length, results.filter((r) => r.verdict === 'correct').length, exercises.length);

  const settle = (grade: PolaGrade) => {
    setFeedback(grade);
    setResults((previous) => [...previous, grade]);
  };

  if (!current) {
    const count = (verdict: PolaGrade['verdict']) => results.filter((r) => r.verdict === verdict).length;
    return <SessionSummary total={results.length} correct={count('correct')} skipped={count('skipped')} onAgain={onAgain} />;
  }

  return (
    <>
      <ProgressBar label={ui.sessionProgress} value={index + 1} max={exercises.length} />
      <Card>
        <div className="space-y-2 break-words py-6 text-center">
          <p className="text-xs font-medium text-muted-foreground" lang="id">
            {current.sentence.topic.replace(/_/g, ' ')}
          </p>
          <p className="font-jp text-3xl font-semibold leading-snug text-primary" lang="ja">
            {template(current.sentence)}
          </p>
          <p className="text-sm text-muted-foreground" lang="id">
            {current.prompt}
          </p>
        </div>
        <AnswerForm
          key={index}
          label={ui.typeSentenceJa}
          lang="ja"
          answered={!!feedback}
          onSubmit={(text) => settle(judgePola(current, text, japaneseCanon))}
          onSkip={() => settle({ verdict: 'skipped', given: '', expected: current.sentence.sentence, message: '' })}
        />
        {feedback && (
          <GrammarFeedback
            key={`feedback-${index}`}
            grade={feedback}
            last={index + 1 === exercises.length}
            onNext={() => {
              setFeedback(null);
              setIndex(index + 1);
            }}
          />
        )}
      </Card>
      <SessionGuard active />
    </>
  );
}

export function Pola() {
  const { key } = useLocation();
  const [round, setRound] = useState(0);
  return <PolaScreen key={`${key}-${round}`} onAgain={() => setRound(round + 1)} />;
}

function PolaScreen({ onAgain }: { onAgain: () => void }) {
  const t = useT();
  const { patternId, count, lesson } = useRouteParams('pola') ?? {};
  const navigator = useNavigator();
  const load = useCallback(
    async ({ sentences }: Repositories): Promise<PolaExercise[]> => {
      const [pola, kosakata] = await Promise.all([sentences.getPatterns(), sentences.getVocabulary()]);
      const polaId = patternId === undefined ? undefined : Number(patternId);
      try {
        return buildPolaSession({ pola, kosakata }, { polaId, count, lesson }).exercises;
      } catch (error) {
        if (error instanceof PolaError) return [];
        throw error;
      }
    },
    [patternId, count, lesson],
  );
  const query = useQuery(load);

  return (
    <SessionFrame route="pola" fallback="grammar">
      <QueryView query={query} errorMessage={t('exerciseErr')}>
        {(exercises) =>
          exercises.length === 0 ? (
            <EmptyState
              message={t('noSentencePatternsSel')}
              actionLabel={t('backLabel')}
              onAction={() => navigator.go('grammar')}
            />
          ) : (
            <PolaSessionView exercises={exercises} onAgain={onAgain} />
          )
        }
      </QueryView>
    </SessionFrame>
  );
}
