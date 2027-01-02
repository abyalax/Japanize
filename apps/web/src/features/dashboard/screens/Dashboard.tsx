import { Button } from '@/components/Button';
import { QueryView } from '@/components/QueryView';
import { ErrorState, LoadingRows } from '@/components/States';
import { StatsOverview } from '@/components/StatsOverview';
import { useQuery } from '@/data/context';
import { loadOverview } from '@/data/overview';
import { useWebUi } from '@/lib/i18n';
import { Hero } from '../components/Hero';
import { LessonPicker } from '../components/LessonPicker';
import { LevelAndLength, ModePicker, SwitchRow } from '../components/SessionOptions';
import { useDashboard } from '../hooks/useDashboard';

const DIVIDER = 'border-t border-border';

export function Dashboard() {
  const ui = useWebUi();
  const { status, retry, lessons, settings, lesson, count, change, start } = useDashboard();
  const overview = useQuery(loadOverview);
  return (
    <div className="mx-auto grid max-w-md grid-cols-1 gap-8 px-4 py-5 lg:max-w-6xl lg:grid-cols-2 lg:items-start">
      <div className="min-w-0 space-y-8">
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
                  title={ui.showRomaji}
                  description={ui.showRomajiDesc}
                  checked={!settings.hideRomaji}
                  onChange={(show) => change({ hideRomaji: !show })}
                />
                <SwitchRow
                  title={ui.hints}
                  description={ui.hintsDesc}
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
      {settings && (
        <QueryView query={overview} errorMessage="Your stats could not be loaded.">
          {(view) => <StatsOverview view={view} />}
        </QueryView>
      )}
    </div>
  );
}
