import { Patterns } from '../../screens/Patterns.js';
import { type CliRoute, SHELL_META } from '../types.js';
import { useGrammarRoute } from './useGrammarRoute.js';

function PatternsRoute() {
  const { params, patterns } = useGrammarRoute('patterns');
  return <Patterns patterns={patterns()} patternId={params.patternId} />;
}

export const patternsRoute: CliRoute = { meta: SHELL_META, Component: PatternsRoute };
