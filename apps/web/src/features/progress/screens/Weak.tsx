import { fill, SCREEN_TEXT } from '@japanize/i18n';
import { useRouteParams } from '@japanize/router';
import { cardKey } from '@japanize/shared';
import { Button } from '@/components/Button';
import { ListRow } from '@/components/Card';
import { QueryView } from '@/components/QueryView';
import { EmptyState } from '@/components/States';
import { useQuery } from '@/data/context';
import { loadWordProgress } from '@/data/progress';
import type { Repositories } from '@/data/types';
import { useMessages } from '@/lib/i18n';
import { useNavigator } from '@/lib/navigation';

async function loadWeak(repositories: Repositories) {
  const { cards, store } = await loadWordProgress(repositories);
  return store.weakList(cards, cards.length);
}

export function Weak() {
  const text = useMessages(SCREEN_TEXT);
  const query = useQuery(loadWeak);
  const navigator = useNavigator();
  const limit = useRouteParams('weak')?.limit;

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-5">
      <QueryView query={query} errorMessage={text.weakLoadFailed}>
        {(weak) =>
          weak.length === 0 ? (
            <EmptyState
              message={text.weakNone}
              actionLabel={text.startQuiz}
              onAction={() => navigator.go('quiz', { session: Date.now() })}
            />
          ) : (
            <>
              <ul className="space-y-2">
                {weak.slice(0, limit || undefined).map(({ card, wrong }) => (
                  <li key={cardKey(card)}>
                    <ListRow title={card.ja} subtitle={card.idn} trailing={fill(text.misses, { n: wrong })} />
                  </li>
                ))}
              </ul>
              <Button onClick={() => navigator.go('quiz', { session: Date.now(), source: 'weak' })}>{text.practiceWeak}</Button>
            </>
          )
        }
      </QueryView>
    </div>
  );
}
