import { Button } from '@/components/Button';
import { ErrorState, LoadingRows } from '@/components/States';
import { Hero } from '../components/Hero';
import { LessonPicker } from '../components/LessonPicker';
import { LevelAndLength, ModePicker, SwitchRow } from '../components/SessionOptions';
import { useDashboard } from '../hooks/useDashboard';

const DIVIDER = 'border-t border-border';

export function Dashboard() {
  const { status, retry, lessons, settings, lesson, count, change, start } = useDashboard();
  return (
    <div className="mx-auto max-w-md space-y-8 px-4 py-5">
      <Hero />
      {status === 'loading' && <LoadingRows />}
      {status === 'error' && <ErrorState message="Your lessons could not be loaded." onRetry={retry} />}
      {settings && (
        <div className="surface-card space-y-7 rounded-2xl p-6">
          <LessonPicker
            lessons={lessons}
            selected={lesson}
            onSelect={(next) => change({ lessons: next === undefined ? 'all' : String(next) })}
          />
          <hr className={DIVIDER} />
          <LevelAndLength count={count} onCount={(next) => change({ count: next })} />
          <ModePicker mode={settings.mode} onMode={(mode) => change({ mode })} />
          <hr className={DIVIDER} />
          <div className="space-y-4">
            <div className="flex flex-wrap gap-6">
              <SwitchRow
                title="Show Romaji"
                description="Display pronunciation guide"
                checked={!settings.hideRomaji}
                onChange={(show) => change({ hideRomaji: !show })}
              />
              <SwitchRow
                title="Hints"
                description="Allow subtle cue button"
                checked={settings.hints}
                onChange={(hints) => change({ hints })}
              />
            </div>
            <Button className="py-3.5 tracking-wide" onClick={() => void start()}>
              Start Quiz
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
