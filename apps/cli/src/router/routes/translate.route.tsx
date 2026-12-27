import { reportGrammar } from '../../onboarding/report.js';
import { GrammarTranslate } from '../../screens/GrammarTranslate.js';
import { type CliRoute, SHELL_META } from '../types.js';
import { useExerciseSummary } from './useExerciseSummary.js';
import { useGrammarRoute } from './useGrammarRoute.js';

function TranslateRoute() {
  const { app, params, session, patterns, setCapturing, learnHost } = useGrammarRoute('translate');
  const summary = useExerciseSummary(session, 'Terjemahan');
  return (
    <GrammarTranslate
      key={session}
      db={app.db}
      patterns={patterns()}
      params={params}
      setCapture={setCapturing}
      useCookedMode={params.useCookedMode}
      onComplete={(attempts) => {
        summary.complete(attempts.length);
        reportGrammar(learnHost, attempts);
      }}
    />
  );
}

export const translateRoute: CliRoute = { meta: SHELL_META, Component: TranslateRoute };
