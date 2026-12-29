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
import { useNavigator } from '@/lib/navigation';

const DEFAULT_LIMIT = 20;

export function History() {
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

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-5">
      <QueryView query={query} errorMessage="Your history could not be loaded.">
        {({ sessions, missed }) =>
          sessions.length === 0 ? (
            <EmptyState
              message="No sessions yet."
              actionLabel="Start a quiz"
              onAction={() => navigator.go('quiz', { session: Date.now() })}
            />
          ) : (
            <>
              <ul className="space-y-2">
                {sessions.map((session) => (
                  <li key={session.id}>
                    <ListRow
                      title={sessionDate(session.startedAt)}
                      subtitle={session.lessons === 'all' ? 'Quiz, All lessons' : `Quiz, Lesson ${session.lessons}`}
                      trailing={session.summary && `${session.summary.points}/${session.summary.total}`}
                    />
                  </li>
                ))}
              </ul>
              {missed > 0 && (
                <Button variant="secondary" onClick={() => navigator.go('quiz', { session: Date.now(), source: 'missed' })}>
                  Retry last mistakes
                </Button>
              )}
            </>
          )
        }
      </QueryView>
    </div>
  );
}
