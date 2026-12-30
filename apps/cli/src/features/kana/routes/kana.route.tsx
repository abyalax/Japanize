import type { CliRoute } from '../../../router/types.js';
import { useServices } from '../../../shell/services.js';
import { useScreenSummary } from '../../../shell/transcript.js';
import { KanaChart } from '../components/KanaChart.js';
import { takeKanaReturn } from '../returnTo.js';

function KanaRoute() {
  const { settings, setScreen } = useServices();
  useScreenSummary(['Tabel hiragana & katakana']);
  return <KanaChart hideRomaji={settings.hideRomaji} onClose={() => setScreen(takeKanaReturn())} />;
}

export const kanaRoute: CliRoute = {
  meta: { keys: 'shell', header: 'compact', ownsArrows: true, selfPaged: true },
  Component: KanaRoute,
};
