import { useRouteParams } from '@japanize/router';
import { History } from '../../app/screens/History.js';
import { useServices } from '../../shell/services.js';
import { useScreenSummary } from '../../shell/transcript.js';
import { type CliRoute, SHELL_META } from '../types.js';

function HistoryRoute() {
  const { app, settings } = useServices();
  const params = useRouteParams('history');
  useScreenSummary([`${params?.limit ?? 10} sesi terakhir`]);
  return <History db={app.db} limit={params?.limit ?? 10} locale={settings.locale} />;
}

export const historyRoute: CliRoute = { meta: SHELL_META, Component: HistoryRoute };
