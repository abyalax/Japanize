import { useRouteParams } from '@japanize/router';
import { History } from '../../screens/History.js';
import { useServices } from '../../shell/services.js';
import { type CliRoute, SHELL_META } from '../types.js';

function HistoryRoute() {
  const { app } = useServices();
  const params = useRouteParams('history');
  return <History db={app.db} limit={params?.limit ?? 10} />;
}

export const historyRoute: CliRoute = { meta: SHELL_META, Component: HistoryRoute };
