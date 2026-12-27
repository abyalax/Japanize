import { GrammarStats } from '../../screens/GrammarStats.js';
import { useScreenSummary } from '../../shell/transcript.js';
import { type CliRoute, SHELL_META } from '../types.js';
import { useGrammarRoute } from './useGrammarRoute.js';

function GrammarStatsRoute() {
  const { app, session, patterns } = useGrammarRoute('gstats');
  useScreenSummary(['Statistik tata bahasa']);
  return <GrammarStats key={session} db={app.db} patterns={patterns()} />;
}

export const gstatsRoute: CliRoute = { meta: SHELL_META, Component: GrammarStatsRoute };
