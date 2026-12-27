import { GlobalSearch } from '../../components/search/GlobalSearch.js';
import { useServices } from '../../shell/services.js';
import { useScreenSummary } from '../../shell/transcript.js';
import type { CliRoute } from '../types.js';

function SearchRoute() {
  const { app, cardsVersion, setScreen, setInputFocused } = useServices();
  useScreenSummary(['Pencarian global kosakata']);
  return (
    <GlobalSearch db={app.db} version={cardsVersion} onClose={() => setScreen('dashboard')} setInputFocused={setInputFocused} />
  );
}

export const searchRoute: CliRoute = {
  meta: { keys: 'shell', header: 'compact', ownsCtrlF: true, ownsArrows: true, selfPaged: true },
  Component: SearchRoute,
};
