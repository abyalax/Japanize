import type { BuilderPiece } from '@japanize/grammar';
import { useSentenceBuilder } from '@japanize/hooks';
import { WEB_TEXT } from '@japanize/i18n';
import { useState } from 'react';
import { useLocation } from 'react-router';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ProgressBar } from '@/components/Practice';
import { QueryView } from '@/components/QueryView';
import { SessionFrame } from '@/components/SessionFrame';
import { SessionGuard } from '@/components/SessionGuard';
import { useMessages, useT, useWebUi } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { GrammarFeedback } from '../components/GrammarFeedback';
import { PatternSessionEnd } from '../components/SessionSummary';
import { type GrammarData, useGrammarData } from '../hooks/useGrammarData';
import { usePatternExamples } from '../hooks/usePatternExamples';
import { japaneseCanon } from '../hooks/useRecordAttempt';

const PIECE = 'pill-btn rounded-xl px-4 py-3 font-jp text-base';

function BuildSession({ data, onAgain }: { data: GrammarData; onAgain: () => void }) {
  const t = useT();
  const ui = useWebUi();
  const text = useMessages(WEB_TEXT);
  const { examples, record, end } = usePatternExamples(data.patterns, 'build');
  const session = useSentenceBuilder({ patterns: data.patterns, examples, canon: japaneseCanon, onAttempt: record });
  const { current, feedback } = session;

  if (!current) return <PatternSessionEnd {...end} summary={session.summary} onAgain={onAgain} />;

  const byId = new Map(current.pieces.map((piece) => [piece.id, piece]));
  const chosen = session.arrangement.flatMap((id): BuilderPiece[] => {
    const piece = byId.get(id);
    return piece ? [piece] : [];
  });

  return (
    <>
      <ProgressBar label={ui.sessionProgress} value={session.index + 1} max={session.total} />
      <Card className="space-y-6 p-6">
        <h2 className="break-words text-2xl font-bold text-primary" lang="id">
          {current.prompt}
        </h2>
        <ul aria-label={ui.yourSentence} className="surface-soft flex min-h-[130px] flex-wrap content-start gap-2 rounded-xl p-4">
          {chosen.map((piece) => (
            <li key={piece.id} className={PIECE} lang="ja">
              {piece.text}
            </li>
          ))}
        </ul>
        <fieldset className="flex flex-wrap justify-center gap-2">
          <legend className="sr-only">{text.pieces}</legend>
          {session.remaining.map((piece) => (
            <button
              key={piece.id}
              type="button"
              lang="ja"
              disabled={!!feedback}
              aria-description={session.hintPieceId === piece.id ? t('suggestedPiece') : undefined}
              onClick={() => session.pick(piece.id)}
              className={cn(PIECE, session.hintPieceId === piece.id && 'selected')}
            >
              {piece.text}
            </button>
          ))}
        </fieldset>
        {feedback ? (
          <GrammarFeedback
            grade={feedback.grade}
            formula={session.pattern?.formula}
            last={session.index + 1 === session.total}
            onNext={session.next}
          />
        ) : (
          <>
            {session.offTrack && <output className="block text-xs text-error">{text.undoFirst}</output>}
            <div className="grid grid-cols-3 gap-2">
              <Button variant="secondary" onClick={session.hint}>
                {t('hint')}
              </Button>
              <Button variant="secondary" onClick={session.undo}>
                {t('undo')}
              </Button>
              <Button variant="secondary" onClick={session.clear}>
                {t('clear')}
              </Button>
            </div>
            <Button onClick={() => session.submit()} disabled={!session.complete}>
              {t('checkAnswerBtn')}
            </Button>
          </>
        )}
      </Card>
      <SessionGuard active={!session.finished} />
    </>
  );
}

export function Build() {
  const { key } = useLocation();
  return <BuildScreen key={key} />;
}

function BuildScreen() {
  const t = useT();
  const query = useGrammarData();
  const [round, setRound] = useState(0);
  return (
    <SessionFrame route="build" fallback="grammar">
      <QueryView query={query} errorMessage={t('exerciseErr')}>
        {(data) => <BuildSession key={round} data={data} onAgain={() => setRound(round + 1)} />}
      </QueryView>
    </SessionFrame>
  );
}
