import { useExerciseSummary } from '../../../router/routes/useExerciseSummary';
import { useGrammarRoute } from '../../../router/routes/useGrammarRoute';
import { type CliRoute, SHELL_META } from '../../../router/types';
import { reportSentences } from '../../onboarding/report';
import { Pola } from '../screens/Pola.js';

function PolaRoute() {
  const { app, params, session, setCapturing, learnHost } = useGrammarRoute('pola');
  const summary = useExerciseSummary(session, 'Latihan pola kalimat');
  return (
    <Pola
      key={session}
      dataDir={app.dataDir}
      params={params}
      setCapture={setCapturing}
      onComplete={(exercises, grades) => {
        summary.complete(exercises.length);
        reportSentences(learnHost, exercises, grades);
      }}
    />
  );
}

export const polaRoute: CliRoute = { meta: SHELL_META, Component: PolaRoute };
