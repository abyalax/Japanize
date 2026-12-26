import { Stats } from '../../screens/Stats.js';
import { useServices } from '../../shell/services.js';
import { type CliRoute, SHELL_META } from '../types.js';

function StatsRoute() {
  const { progress, cards } = useServices();
  return <Stats progress={progress} cards={cards} />;
}

export const statsRoute: CliRoute = { meta: SHELL_META, Component: StatsRoute };
