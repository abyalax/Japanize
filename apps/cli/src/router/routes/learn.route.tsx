import { Learn } from '../../screens/Learn.js';
import { useServices } from '../../shell/services.js';
import type { CliRoute } from '../types.js';

function LearnRoute() {
  const { learnHost, paletteOpen, sidebarActive, setScreen } = useServices();
  return <Learn host={learnHost} active={!paletteOpen && !sidebarActive} onClose={() => setScreen('dashboard')} />;
}

export const learnRoute: CliRoute = {
  meta: { keys: 'shell', header: 'compact', ownsEscape: true, ownsArrows: true },
  Component: LearnRoute,
};
