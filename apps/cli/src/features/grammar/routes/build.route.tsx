import { useExerciseSummary } from '../../../router/routes/useExerciseSummary.js';
import { useGrammarRoute } from '../../../router/routes/useGrammarRoute.js';
import { type CliRoute, SHELL_META } from '../../../router/types.js';
import { reportGrammar } from '../../onboarding/report.js';
import { GrammarBuilder } from '../screens/GrammarBuilder.js';

function BuildRoute() {
  const { app, params, session, patterns, paletteOpen, sidebarActive, ctx, learnHost } = useGrammarRoute('build');
  const summary = useExerciseSummary(session, 'Susun kalimat');
  return (
    <GrammarBuilder
      key={session}
      db={app.db}
      patterns={patterns()}
      params={params}
      paletteOpen={paletteOpen || sidebarActive}
      controls={ctx.grammar}
      onComplete={(attempts) => {
        summary.complete(attempts.length);
        reportGrammar(learnHost, attempts);
      }}
    />
  );
}

export const buildRoute: CliRoute = { meta: SHELL_META, Component: BuildRoute };
