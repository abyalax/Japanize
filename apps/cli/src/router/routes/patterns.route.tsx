import { Patterns } from '../../screens/Patterns.js';
import { useScreenSummary } from '../../shell/transcript.js';
import { type CliRoute, SHELL_META } from '../types.js';
import { useGrammarRoute } from './useGrammarRoute.js';

function PatternsRoute() {
  const { params, patterns } = useGrammarRoute('patterns');
  useScreenSummary([params.patternId ? `Detail pola ${params.patternId}` : 'Daftar pola']);
  return <Patterns patterns={patterns()} patternId={params.patternId} />;
}

export const patternsRoute: CliRoute = { meta: SHELL_META, Component: PatternsRoute };
