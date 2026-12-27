import { type CliRoute, SHELL_META } from '../../../router/types';
import { useServices } from '../../../shell/services';
import { useScreenSummary } from '../../../shell/transcript';
import { Stats } from '../screens/Stats';

function StatsRoute() {
  const { progress, cards } = useServices();
  useScreenSummary([`${cards.length} kartu · ${progress.stats.dueCount(cards)} jatuh tempo`]);
  return <Stats progress={progress} cards={cards} />;
}

export const statsRoute: CliRoute = { meta: SHELL_META, Component: StatsRoute };
