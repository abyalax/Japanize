import type { WebStringKey } from '@japanize/i18n';
import type { ResultView, Step, UnitRef } from '@japanize/onboarding';
import { useCallback, useState } from 'react';
import { Button } from '@/components/Button';
import { Card, ListRow } from '@/components/Card';
import { ProgressBar } from '@/components/Practice';
import { QueryView } from '@/components/QueryView';
import { useQuery } from '@/data/context';
import type { LearnOverview } from '@/data/learn';
import { useLearnHost } from '@/data/learnContext';
import { type T, useT, useWebUi } from '@/lib/i18n';
import { useNavigator } from '@/lib/navigation';

const TRACK_KEY: Record<string, WebStringKey> = {
  lesson: 'trackLesson',
  grammar: 'trackGrammar',
  sentences: 'trackSentences',
};
const percent = (value: number) => `${Math.round(value * 100)}%`;

function unitName({ track, number }: UnitRef, t: T): string {
  const key = TRACK_KEY[track];
  return `${key ? t(key) : track} ${number}`;
}

/** Baris kedua kartu: kosakata dan pola kalimat diterjemahkan; pola tata bahasa memakai judulnya. */
function unitSubtitle(step: Step, t: T): string {
  if (step.ref.track === 'lesson') return t('vocabulary');
  if (step.ref.track === 'sentences') return t('sentencePatternsN', { n: step.unit.itemCount });
  return step.unit.title;
}

function status(step: Step, t: T): string {
  if (step.status === 'passed') return t('statusDone');
  if (step.status === 'skipped') return t('statusSkipped');
  if (step.status === 'unavailable') return t('statusSoon');
  if (step.isNext) return t('statusNow');
  return step.status === 'in-progress' ? t('statusStarted') : t('statusLater');
}

function lastMessage({ outcome, accuracy, targetAccuracy, ref }: ResultView, t: T): string {
  const unit = unitName(ref, t);
  if (outcome === 'passed') return t('unitPassed', { unit, pct: percent(accuracy) });
  if (outcome === 'incomplete') return t('unitIncomplete', { unit });
  return t('unitNeeds', { unit, pct: percent(accuracy), target: percent(targetAccuracy) });
}

interface JourneyProps {
  overview: LearnOverview;
  onStart: (ref: UnitRef) => void;
  onListen: (lesson: number) => void;
}

function Journey({ overview: { next, completed, steps, last, saveFailed }, onStart, onListen }: JourneyProps) {
  const ui = useWebUi();
  const t = useT();
  const active = steps.filter((s) => s.status !== 'unavailable' && s.status !== 'skipped');
  const passed = active.filter((s) => s.status === 'passed').length;

  return (
    <>
      {last && <output className="surface-soft block rounded-xl p-4 text-sm">{lastMessage(last, t)}</output>}
      {saveFailed && (
        <p role="alert" className="text-xs text-error">
          {t('learnSaveErr')}
        </p>
      )}
      <Card>
        <div>
          <h2 className="text-lg font-bold text-primary">{completed ? t('allStepsDone') : t('nextStep')}</h2>
          {next && (
            <p className="mt-1 text-sm text-muted-foreground">
              {unitName(next.step.ref, t)}, <span lang="id">{unitSubtitle(next.step, t)}</span>
            </p>
          )}
        </div>
        <ProgressBar label={ui.journeyProgress} value={passed} max={active.length} />
        {next && (
          <>
            <p className="text-xs text-muted-foreground">
              {t('questionsSummary', { q: next.questions, min: next.estMinutes, pass: percent(next.passAccuracy) })}
            </p>
            <Button onClick={() => onStart(next.step.ref)}>{ui.continueBtn}</Button>
            {next.listening && (
              <Button variant="secondary" onClick={() => onListen(next.step.ref.number)}>
                {t('listenLesson', { n: next.step.ref.number })}
              </Button>
            )}
          </>
        )}
      </Card>
      <ul className="space-y-2">
        {steps.map((step) => (
          <li key={`${step.ref.track}:${step.ref.number}`}>
            <ListRow
              title={unitName(step.ref, t)}
              subtitle={unitSubtitle(step, t)}
              trailing={status(step, t)}
              onClick={step.status === 'unavailable' ? undefined : () => onStart(step.ref)}
            />
          </li>
        ))}
      </ul>
    </>
  );
}

export function Learn() {
  const host = useLearnHost();
  const navigator = useNavigator();
  const t = useT();
  const load = useCallback(() => host.overview(), [host]);
  const query = useQuery(load);
  const [failed, setFailed] = useState(false);

  const start = (ref: UnitRef) => {
    setFailed(false);
    host
      .start(ref)
      .then((launch) => {
        if (launch) navigator.go(launch.route, { ...launch.params, session: Date.now() });
      })
      .catch((error: unknown) => {
        console.error(error);
        setFailed(true);
      });
  };

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-5">
      {failed && (
        <p role="alert" className="text-xs text-error">
          {t('learnStepErr')}
        </p>
      )}
      <QueryView query={query} errorMessage={t('learnErr')}>
        {(overview) => (
          <Journey overview={overview} onStart={start} onListen={(lesson) => navigator.go('listening', { lesson })} />
        )}
      </QueryView>
    </div>
  );
}
