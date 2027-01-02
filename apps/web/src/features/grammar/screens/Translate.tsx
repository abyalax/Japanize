import type { TranslationDirection } from '@japanize/grammar';
import { useTranslationSession } from '@japanize/hooks';
import { useRouteParams } from '@japanize/router';
import { useState } from 'react';
import { useLocation } from 'react-router';
import { Card } from '@/components/Card';
import { PillGroup } from '@/components/PillGroup';
import { BigPrompt, ProgressBar } from '@/components/Practice';
import { QueryView } from '@/components/QueryView';
import { SessionFrame } from '@/components/SessionFrame';
import { SessionGuard } from '@/components/SessionGuard';
import { useT, useWebUi } from '@/lib/i18n';
import { AnswerForm } from '../components/AnswerForm';
import { GrammarFeedback } from '../components/GrammarFeedback';
import { PatternSessionEnd } from '../components/SessionSummary';
import { type GrammarData, useGrammarData } from '../hooks/useGrammarData';
import { usePatternExamples } from '../hooks/usePatternExamples';
import { japaneseCanon } from '../hooks/useRecordAttempt';

const DIRECTIONS = [
  { value: 'ja-id', label: 'JA → ID' },
  { value: 'id-ja', label: 'ID → JA' },
] as const;

interface TranslateSessionProps {
  data: GrammarData;
  direction: TranslationDirection;
  onDirection: (direction: TranslationDirection) => void;
  onAgain: () => void;
}

function TranslateSession({ data, direction, onDirection, onAgain }: TranslateSessionProps) {
  const t = useT();
  const ui = useWebUi();
  const { examples, record, end } = usePatternExamples(data.patterns, 'translate');
  const toJapanese = direction === 'id-ja';
  const session = useTranslationSession({
    patterns: data.patterns,
    examples,
    direction,
    typo: data.typo,
    canon: toJapanese ? japaneseCanon : undefined,
    onAttempt: record,
  });
  const { current, feedback } = session;

  if (!current) return <PatternSessionEnd {...end} summary={session.summary} onAgain={onAgain} />;

  return (
    <>
      <ProgressBar label={ui.sessionProgress} value={session.index + 1} max={session.total} />
      <Card>
        <PillGroup label={ui.direction} options={DIRECTIONS} value={direction} onChange={onDirection} />
        <BigPrompt
          prompt={current.prompt}
          lang={toJapanese ? 'id' : 'ja'}
          note={toJapanese ? t('translateIntoJa') : t('translateIntoId')}
        />
        <AnswerForm
          key={session.index}
          label={ui.yourAnswer}
          lang={toJapanese ? 'ja' : 'id'}
          answered={!!feedback}
          onSubmit={session.submit}
          onSkip={() => session.submit('')}
        />
        {feedback && (
          <GrammarFeedback
            key={`feedback-${session.index}`}
            grade={feedback.grade}
            formula={session.pattern?.formula}
            last={session.index + 1 === session.total}
            onNext={session.next}
          />
        )}
      </Card>
      <SessionGuard active={!session.finished} />
    </>
  );
}

export function Translate() {
  const { key } = useLocation();
  return <TranslateScreen key={key} />;
}

function TranslateScreen() {
  const t = useT();
  const query = useGrammarData();
  const initial = useRouteParams('translate')?.direction ?? 'ja-id';
  const [direction, setDirection] = useState<TranslationDirection>(initial);
  const [round, setRound] = useState(0);
  return (
    <SessionFrame route="translate" fallback="grammar">
      <QueryView query={query} errorMessage={t('exerciseErr')}>
        {(data) => (
          <TranslateSession
            // ganti arah memulai sesi baru
            key={`${direction}-${round}`}
            data={data}
            direction={direction}
            onDirection={setDirection}
            onAgain={() => setRound(round + 1)}
          />
        )}
      </QueryView>
    </SessionFrame>
  );
}
