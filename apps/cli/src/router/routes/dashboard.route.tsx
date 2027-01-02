import { createCliDashboard } from '../../dashboard/index.js';
import { Dashboard } from '../../features/dashboard/screens/Dashboard.js';
import { useServices } from '../../shell/services.js';
import type { CliRoute } from '../types.js';

function DashboardRoute() {
  const { app, vocab, log, cards, lessonCount, progress, learnHost } = useServices();
  // murah (beberapa query baca) dan selalu segar setelah sesi atau edit deck
  const summary = createCliDashboard({ db: app.db, dataDir: app.dataDir, appRoot: app.appRoot }).summary();
  return (
    <Dashboard
      deck={vocab.deck}
      deckError={vocab.error}
      log={log}
      cardCount={cards.length}
      lessonCount={lessonCount}
      dueCount={progress.stats.dueCount(cards)}
      learn={learnHost.engine.dashboard()}
      summary={summary}
    />
  );
}

export const dashboardRoute: CliRoute = { meta: { keys: 'palette', header: 'full' }, Component: DashboardRoute };
