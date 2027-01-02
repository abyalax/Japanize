import { WEB_TEXT } from '@japanize/i18n';
import { cardKey } from '@japanize/shared';
import { Button } from '@/components/Button';
import { Card, ListRow, SectionHeading } from '@/components/Card';
import { ProgressBar } from '@/components/Practice';
import { QueryView } from '@/components/QueryView';
import { EmptyState } from '@/components/States';
import { useQuery } from '@/data/context';
import { loadWordProgress } from '@/data/progress';
import type { Repositories } from '@/data/types';
import { daysAgo } from '@/lib/date';
import { type T, useMessages, useT, useWebUi } from '@/lib/i18n';
import { useNavigator } from '@/lib/navigation';

async function loadReview(repositories: Repositories) {
  const { cards, store } = await loadWordProgress(repositories);
  const due = store.dueCards(cards).map((card) => ({ card, dueAt: store.get(cardKey(card))?.dueAt ?? null }));
  const waiting = new Set(due.map(({ card }) => cardKey(card)));
  // kata yang sudah dijawab hari ini dan tidak lagi jatuh tempo
  const done = store.all().filter((s) => s.lastSeenAt && daysAgo(s.lastSeenAt) === 0 && !waiting.has(s.cardKey)).length;
  return { due, done };
}

function dueLabel(dueAt: string | null, t: T): string {
  const late = dueAt ? daysAgo(dueAt) : 0;
  if (late <= 0) return t('dueToday');
  return late === 1 ? t('lateOne') : t('lateN', { n: late });
}

export function Review() {
  const t = useT();
  const ui = useWebUi();
  const text = useMessages(WEB_TEXT);
  const query = useQuery(loadReview);
  const navigator = useNavigator();

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-5 lg:max-w-4xl">
      <QueryView query={query} errorMessage={t('reviewErr')}>
        {({ due, done }) =>
          due.length === 0 ? (
            <EmptyState
              message={t('nothingDue')}
              actionLabel={t('startQuizLink')}
              onAction={() => navigator.go('quiz', { session: Date.now() })}
            />
          ) : (
            <>
              <Card>
                <SectionHeading
                  title={due.length === 1 ? t('itemsDueOne') : t('itemsDueN', { n: due.length })}
                  subtitle={ui.scheduledSpaced}
                />
                <ProgressBar label={ui.reviewedToday} value={done} max={done + due.length} />
                <Button onClick={() => navigator.go('quiz', { session: Date.now(), source: 'due' })}>{text.startReview}</Button>
              </Card>
              <ul className="grid grid-cols-1 gap-2 lg:grid-cols-2">
                {due.map(({ card, dueAt }) => (
                  <li key={cardKey(card)}>
                    <ListRow title={card.ja} subtitle={card.idn} trailing={dueLabel(dueAt, t)} />
                  </li>
                ))}
              </ul>
            </>
          )
        }
      </QueryView>
    </div>
  );
}
