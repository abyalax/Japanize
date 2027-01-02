import { loadSettings } from '@japanize/database';
import type { CliRoute } from '../../../router/types.js';
import { useServices } from '../../../shell/services.js';
import { useScreenSummary } from '../../../shell/transcript.js';
import { GlobalSearch } from '../components/GlobalSearch.js';

function SearchRoute() {
  const { app, cardsVersion, setScreen, setInputFocused } = useServices();
  useScreenSummary(['Pencarian global kosakata']);
  const locale = loadSettings(app.db).locale;
  return (
    <GlobalSearch
      db={app.db}
      version={cardsVersion}
      locale={locale}
      onClose={() => setScreen('dashboard')}
      setInputFocused={setInputFocused}
    />
  );
}

export const searchRoute: CliRoute = {
  meta: { keys: 'shell', header: 'compact', ownsCtrlF: true, ownsArrows: true, selfPaged: true },
  Component: SearchRoute,
};
