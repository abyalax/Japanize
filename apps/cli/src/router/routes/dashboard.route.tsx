import { Dashboard } from '../../features/dashboard/screens/Dashboard.js';
import { useServices } from '../../shell/services.js';
import type { CliRoute } from '../types.js';

function DashboardRoute() {
  const { vocab, log, cards, lessonCount, progress, learnHost } = useServices();
  return (
    <Dashboard
      deck={vocab.deck}
      deckError={vocab.error}
      log={log}
      cardCount={cards.length}
      lessonCount={lessonCount}
      dueCount={progress.stats.dueCount(cards)}
      learn={learnHost.engine.dashboard()}
    />
  );
}

export const dashboardRoute: CliRoute = { meta: { keys: 'palette', header: 'full' }, Component: DashboardRoute };
