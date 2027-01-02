import { useRouteParams } from '@japanize/router';
import { Weak } from '../../features/weak/screens/Weak.js';
import { useServices } from '../../shell/services.js';
import { useScreenSummary } from '../../shell/transcript.js';
import { type CliRoute, SHELL_META } from '../types.js';

function WeakRoute() {
  const { progress, cards, settings } = useServices();
  const params = useRouteParams('weak');
  useScreenSummary([`${params?.limit ?? 10} kata paling lemah`]);
  return <Weak progress={progress} cards={cards} limit={params?.limit ?? 10} locale={settings.locale} />;
}

export const weakRoute: CliRoute = { meta: SHELL_META, Component: WeakRoute };
