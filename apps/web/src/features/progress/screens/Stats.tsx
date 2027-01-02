import { WEB_TEXT } from '@japanize/i18n';
import { cardKey } from '@japanize/shared';
import { Button } from '@/components/Button';
import { Card, SoftTile } from '@/components/Card';
import { QueryView } from '@/components/QueryView';
import { EmptyState } from '@/components/States';
import { StatsOverview } from '@/components/StatsOverview';
import { useQuery } from '@/data/context';
import { loadOverview } from '@/data/overview';
import { loadWordProgress } from '@/data/progress';
import type { Repositories } from '@/data/types';
import { useMessages, useWebUi } from '@/lib/i18n';
import { useNavigator } from '@/lib/navigation';

const SHOWN = 3;

async function loadStats(repositories: Repositories) {
  const { cards, store } = await loadWordProgress(repositories);
  const answers = store.totalAnswers;
  const accuracy = answers ? Math.round((store.totalCorrect / answers) * 100) : 0;
  return { answers, accuracy, weak: store.weakList(cards, cards.length) };
}

export function Stats() {
  const ui = useWebUi();
  const text = useMessages(WEB_TEXT);
  const query = useQuery(loadStats);
  const overview = useQuery(loadOverview);
  const navigator = useNavigator();

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-5 lg:max-w-4xl">
      <QueryView query={overview} errorMessage="Your activity could not be loaded.">
        {(view) => (view.empty ? null : <StatsOverview view={view} />)}
      </QueryView>
      <QueryView query={query} errorMessage="Your stats could not be loaded.">
        {({ answers, accuracy, weak }) =>
          answers === 0 ? (
            <EmptyState
              message="No answers yet. Your progress shows up after your first quiz."
              actionLabel="Start a quiz"
              onAction={() => navigator.go('quiz', { session: Date.now() })}
            />
          ) : (
            <Card className="space-y-6 p-6 text-center">
              <h2 className="text-2xl font-bold text-primary">{text.yourProgress}</h2>
              <div className="grid grid-cols-3 gap-3">
                <SoftTile label={ui.answers} value={answers} />
                <SoftTile label={ui.accuracy} value={`${accuracy}%`} />
                <SoftTile label={ui.weakItems} value={weak.length} />
              </div>
              {weak.length > 0 && (
                <>
                  <ul className="space-y-2.5 text-left">
                    {weak.slice(0, SHOWN).map(({ card }) => (
                      <li key={cardKey(card)} className="surface-soft flex items-center justify-between gap-3 rounded-xl p-4">
                        <span className="min-w-0 break-words font-jp text-xl text-primary" lang="ja">
                          {card.ja}
                        </span>
                        <span className="min-w-0 break-words text-right text-sm text-muted-foreground">{card.idn}</span>
                      </li>
                    ))}
                  </ul>
                  <Button onClick={() => navigator.go('quiz', { session: Date.now(), source: 'weak' })}>
                    Practice Weak Items
                  </Button>
                </>
              )}
            </Card>
          )
        }
      </QueryView>
    </div>
  );
}
