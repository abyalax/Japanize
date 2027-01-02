import { useRouteParams } from '@japanize/router';
import { useCallback } from 'react';
import { Button } from '@/components/Button';
import { ListRow } from '@/components/Card';
import { QueryView } from '@/components/QueryView';
import { EmptyState } from '@/components/States';
import { useQuery } from '@/data/context';
import { loadMissedKeys } from '@/data/progress';
import type { Repositories } from '@/data/types';
import { sessionDate } from '@/lib/date';
import { useLocale, useT } from '@/lib/i18n';
import { useNavigator } from '@/lib/navigation';

const DEFAULT_LIMIT = 20;

export function History() {
  const t = useT();
  const limit = useRouteParams('history')?.limit || DEFAULT_LIMIT;
  const load = useCallback(
    async (repositories: Repositories) => {
      const [sessions, missed] = await Promise.all([repositories.stats.getRecentSessions(limit), loadMissedKeys(repositories)]);
      return { sessions, missed: missed.size };
    },
    [limit],
  );
  const query = useQuery(load);
  const navigator = useNavigator();
  const locale = useLocale();
  const dateLabels = { locale, today: (time: string) => t('todayAt', { time }), yesterday: t('yesterday') };

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-5">
      <QueryView query={query} errorMessage={t('historyErr')}>
        {({ sessions, missed }) =>
          sessions.length === 0 ? (
            <EmptyState
              message={t('noSessionsYet')}
              actionLabel={t('startQuizLink')}
              onAction={() => navigator.go('quiz', { session: Date.now() })}
            />
          ) : (
            <>
              <ul className="space-y-2">
                {sessions.map((session) => (
                  <li key={session.id}>
                    <ListRow
                      title={sessionDate(session.startedAt, dateLabels)}
                      subtitle={session.lessons === 'all' ? t('quizAllLessons') : t('quizLesson', { n: session.lessons })}
                      trailing={session.summary && `${session.summary.points}/${session.summary.total}`}
                    />
                  </li>
                ))}
              </ul>
              {missed > 0 && (
                <Button variant="secondary" onClick={() => navigator.go('quiz', { session: Date.now(), source: 'missed' })}>
                  {t('retryMistakes')}
                </Button>
              )}
            </>
          )
        }
      </QueryView>
    </div>
  );
}
