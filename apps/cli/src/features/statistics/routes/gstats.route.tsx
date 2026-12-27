import { useGrammarRoute } from '../../../router/routes/useGrammarRoute';
import { type CliRoute, SHELL_META } from '../../../router/types';
import { useScreenSummary } from '../../../shell/transcript';
import { GrammarStats } from '../screens/GrammarStats';

function GrammarStatsRoute() {
  const { app, session, patterns } = useGrammarRoute('gstats');
  useScreenSummary(['Statistik tata bahasa']);
  return <GrammarStats key={session} db={app.db} patterns={patterns()} />;
}

export const gstatsRoute: CliRoute = { meta: SHELL_META, Component: GrammarStatsRoute };
