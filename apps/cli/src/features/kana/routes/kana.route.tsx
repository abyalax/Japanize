import type { CliRoute } from '../../../router/types.js';
import { useServices } from '../../../shell/services.js';
import { useScreenSummary } from '../../../shell/transcript.js';
import { KanaChart } from '../components/KanaChart.js';

function KanaRoute() {
  const { settings, setScreen } = useServices();
  useScreenSummary(['Tabel hiragana & katakana']);
  return <KanaChart hideRomaji={settings.hideRomaji} onClose={() => setScreen('dashboard')} />;
}

export const kanaRoute: CliRoute = {
  meta: { keys: 'shell', header: 'compact', ownsArrows: true, selfPaged: true },
  Component: KanaRoute,
};
