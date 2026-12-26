import { KanaChart } from '../../components/kana/KanaChart.js';
import { useServices } from '../../shell/services.js';
import type { CliRoute } from '../types.js';

function KanaRoute() {
  const { settings, setScreen } = useServices();
  return <KanaChart hideRomaji={settings.hideRomaji} onClose={() => setScreen('dashboard')} />;
}

export const kanaRoute: CliRoute = { meta: { keys: 'shell', header: 'compact', ownsArrows: true }, Component: KanaRoute };
