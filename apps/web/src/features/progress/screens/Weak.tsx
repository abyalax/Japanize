import { useRouteParams } from '@japanize/router';
import { cardKey } from '@japanize/shared';
import { Button } from '@/components/Button';
import { ListRow } from '@/components/Card';
import { QueryView } from '@/components/QueryView';
import { EmptyState } from '@/components/States';
import { useQuery } from '@/data/context';
import { loadWordProgress } from '@/data/progress';
import type { Repositories } from '@/data/types';
import { useNavigator } from '@/lib/navigation';

async function loadWeak(repositories: Repositories) {
  const { cards, store } = await loadWordProgress(repositories);
  return store.weakList(cards, cards.length);
}

export function Weak() {
  const query = useQuery(loadWeak);
  const navigator = useNavigator();
  const limit = useRouteParams('weak')?.limit;

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-5">
      <QueryView query={query} errorMessage="Your weak words could not be loaded.">
        {(weak) =>
          weak.length === 0 ? (
            <EmptyState
              message="No weak words yet."
              actionLabel="Start a quiz"
              onAction={() => navigator.go('quiz', { session: Date.now() })}
            />
          ) : (
            <>
              <ul className="space-y-2">
                {weak.slice(0, limit || undefined).map(({ card, wrong }) => (
                  <li key={cardKey(card)}>
                    <ListRow title={card.ja} subtitle={card.idn} trailing={wrong === 1 ? '1 miss' : `${wrong} misses`} />
                  </li>
                ))}
              </ul>
              <Button onClick={() => navigator.go('quiz', { session: Date.now(), source: 'weak' })}>Practice weak words</Button>
            </>
          )
        }
      </QueryView>
    </div>
  );
}
