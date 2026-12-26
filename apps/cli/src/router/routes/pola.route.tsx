import { reportSentences } from '../../onboarding/report.js';
import { Pola } from '../../screens/Pola.js';
import { type CliRoute, SHELL_META } from '../types.js';
import { useGrammarRoute } from './useGrammarRoute.js';

function PolaRoute() {
  const { app, params, session, setCapturing, learnHost } = useGrammarRoute('pola');
  return (
    <Pola
      key={session}
      dataDir={app.dataDir}
      params={params}
      setCapture={setCapturing}
      onComplete={(exercises, grades) => reportSentences(learnHost, exercises, grades)}
    />
  );
}

export const polaRoute: CliRoute = { meta: SHELL_META, Component: PolaRoute };
