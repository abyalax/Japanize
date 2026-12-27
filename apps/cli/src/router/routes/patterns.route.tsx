import { Patterns } from '../../app/screens/Patterns.js';
import { useScreenSummary } from '../../shell/transcript.js';
import { type CliRoute, SHELL_META } from '../types.js';
import { useGrammarRoute } from './useGrammarRoute.js';

function PatternsRoute() {
  const { params, patterns, viewport } = useGrammarRoute('patterns');
  useScreenSummary([params.patternId ? `Detail pola ${params.patternId}` : 'Daftar pola']);
  // Scroll to top when entering patterns screen to ensure heading and hints are visible
  viewport.toTop();
  return <Patterns patterns={patterns()} patternId={params.patternId} />;
}

export const patternsRoute: CliRoute = { meta: SHELL_META, Component: PatternsRoute };
