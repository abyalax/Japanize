import { useExerciseSummary } from '../../../router/routes/useExerciseSummary.js';
import { useGrammarRoute } from '../../../router/routes/useGrammarRoute.js';
import { type CliRoute, SHELL_META } from '../../../router/types.js';
import { reportGrammar } from '../../onboarding/report.js';
import { GrammarTranslate } from '../screens/GrammarTranslate.js';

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
