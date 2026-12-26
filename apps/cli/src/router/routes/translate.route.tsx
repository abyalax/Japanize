import { reportGrammar } from '../../onboarding/report.js';
import { GrammarTranslate } from '../../screens/GrammarTranslate.js';
import { type CliRoute, SHELL_META } from '../types.js';
import { useGrammarRoute } from './useGrammarRoute.js';

function TranslateRoute() {
  const { app, params, session, patterns, setCapturing, learnHost } = useGrammarRoute('translate');
  return (
    <GrammarTranslate
      key={session}
      db={app.db}
      patterns={patterns()}
      params={params}
      setCapture={setCapturing}
      useCookedMode={params.useCookedMode}
      onComplete={(attempts) => reportGrammar(learnHost, attempts)}
    />
  );
}

export const translateRoute: CliRoute = { meta: SHELL_META, Component: TranslateRoute };
