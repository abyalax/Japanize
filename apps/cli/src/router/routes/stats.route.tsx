import { Stats } from '../../screens/Stats.js';
import { useServices } from '../../shell/services.js';
import { useScreenSummary } from '../../shell/transcript.js';
import { type CliRoute, SHELL_META } from '../types.js';

function StatsRoute() {
  const { progress, cards } = useServices();
  useScreenSummary([`${cards.length} kartu · ${progress.stats.dueCount(cards)} jatuh tempo`]);
  return <Stats progress={progress} cards={cards} />;
}

export const statsRoute: CliRoute = { meta: SHELL_META, Component: StatsRoute };
