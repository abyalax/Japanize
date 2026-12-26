import { useRouteParams } from '@japanize/router';
import { Weak } from '../../screens/Weak.js';
import { useServices } from '../../shell/services.js';
import { type CliRoute, SHELL_META } from '../types.js';

function WeakRoute() {
  const { progress, cards } = useServices();
  const params = useRouteParams('weak');
  return <Weak progress={progress} cards={cards} limit={params?.limit ?? 10} />;
}

export const weakRoute: CliRoute = { meta: SHELL_META, Component: WeakRoute };
