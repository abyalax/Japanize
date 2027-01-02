import type { ResultView, Step, UnitRef } from '@japanize/onboarding';
import { useCallback, useState } from 'react';
import { Button } from '@/components/Button';
import { Card, ListRow } from '@/components/Card';
import { ProgressBar } from '@/components/Practice';
import { QueryView } from '@/components/QueryView';
import { useQuery } from '@/data/context';
import type { LearnOverview } from '@/data/learn';
import { useLearnHost } from '@/data/learnContext';
import { useWebUi } from '@/lib/i18n';
import { useNavigator } from '@/lib/navigation';

const TRACKS: Record<string, string> = { lesson: 'Lesson', grammar: 'Grammar', sentences: 'Sentences' };
const unitName = ({ track, number }: UnitRef) => `${TRACKS[track] ?? track} ${number}`;
const percent = (value: number) => `${Math.round(value * 100)}%`;

function status(step: Step): string {
  if (step.status === 'passed') return 'Done';
  if (step.status === 'skipped') return 'Skipped';
  if (step.status === 'unavailable') return 'Soon';
  if (step.isNext) return 'Now';
  return step.status === 'in-progress' ? 'Started' : 'Later';
}

function lastMessage({ outcome, accuracy, targetAccuracy, ref }: ResultView): string {
  if (outcome === 'passed') return `${unitName(ref)} passed with ${percent(accuracy)}.`;
  if (outcome === 'incomplete') return `${unitName(ref)}: finish all questions to count the result.`;
  return `${unitName(ref)}: ${percent(accuracy)}, you need ${percent(targetAccuracy)} to pass.`;
}

interface JourneyProps {
  overview: LearnOverview;
  onStart: (ref: UnitRef) => void;
  onListen: (lesson: number) => void;
}

function Journey({ overview: { next, completed, steps, last, saveFailed }, onStart, onListen }: JourneyProps) {
  const ui = useWebUi();
  const active = steps.filter((s) => s.status !== 'unavailable' && s.status !== 'skipped');
  const passed = active.filter((s) => s.status === 'passed').length;

  return (
    <>
      {last && <output className="surface-soft block rounded-xl p-4 text-sm">{lastMessage(last)}</output>}
      {saveFailed && (
        <p role="alert" className="text-xs text-error">
          Your last result could not be saved.
        </p>
      )}
      <Card>
        <div>
          <h2 className="text-lg font-bold text-primary">{completed ? 'All steps done' : 'Next step'}</h2>
          {next && (
            <p className="mt-1 text-sm text-muted-foreground">
              {unitName(next.step.ref)}, <span lang="id">{next.step.unit.title}</span>
            </p>
          )}
        </div>
        <ProgressBar label={ui.journeyProgress} value={passed} max={active.length} />
        {next && (
          <>
            <p className="text-xs text-muted-foreground">
              {next.questions} questions · about {next.estMinutes} min · pass at {percent(next.passAccuracy)}
            </p>
            <Button onClick={() => onStart(next.step.ref)}>{ui.continueBtn}</Button>
            {next.listening && (
              <Button variant="secondary" onClick={() => onListen(next.step.ref.number)}>
                Listen to lesson {next.step.ref.number}
              </Button>
            )}
          </>
        )}
      </Card>
      <ul className="space-y-2">
        {steps.map((step) => (
          <li key={`${step.ref.track}:${step.ref.number}`}>
            <ListRow
              title={unitName(step.ref)}
              subtitle={step.unit.title}
              trailing={status(step)}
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
          This step could not be started.
        </p>
      )}
      <QueryView query={query} errorMessage="Your learning path could not be loaded.">
        {(overview) => (
          <Journey overview={overview} onStart={start} onListen={(lesson) => navigator.go('listening', { lesson })} />
        )}
      </QueryView>
    </div>
  );
}
