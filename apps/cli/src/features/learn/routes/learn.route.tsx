import type { CliRoute } from '../../../router/types.js';
import { useServices } from '../../../shell/services.js';
import { useScreenSummary } from '../../../shell/transcript.js';
import { setKanaReturn } from '../../kana/returnTo.js';
import { Learn } from '../screens/Learn.js';

function LearnRoute() {
  const { learnHost, paletteOpen, sidebarActive, setScreen } = useServices();
  useScreenSummary(['Belajar terpandu']);
  return (
    <Learn
      host={learnHost}
      active={!paletteOpen && !sidebarActive}
      onClose={() => setScreen('dashboard')}
      onKana={(screen) => {
        setKanaReturn('learn');
        setScreen(screen);
      }}
    />
  );
}

export const learnRoute: CliRoute = {
  meta: { keys: 'shell', header: 'compact', ownsEscape: true, ownsArrows: true, selfPaged: true },
  Component: LearnRoute,
};
