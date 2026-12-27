import { DIRECTION_LABEL, MODE_LABEL } from '@japanize/shared';
import { type CliRoute, SHELL_META } from '../../../router/types';
import { useServices } from '../../../shell/services';
import { useScreenSummary } from '../../../shell/transcript';
import { SettingsScreen } from '../screens/Settings';

function SettingsRoute() {
  const { app, settings } = useServices();
  useScreenSummary([`${DIRECTION_LABEL[settings.direction]} · ${MODE_LABEL[settings.mode]}`]);
  return <SettingsScreen db={app.db} />;
}

export const settingsRoute: CliRoute = { meta: SHELL_META, Component: SettingsRoute };
