import { DIRECTION_LABEL, MODE_LABEL } from '@japanize/shared';
import { SettingsScreen } from '../../screens/Settings.js';
import { useServices } from '../../shell/services.js';
import { useScreenSummary } from '../../shell/transcript.js';
import { type CliRoute, SHELL_META } from '../types.js';

function SettingsRoute() {
  const { app, settings } = useServices();
  useScreenSummary([`${DIRECTION_LABEL[settings.direction]} · ${MODE_LABEL[settings.mode]}`]);
  return <SettingsScreen db={app.db} />;
}

export const settingsRoute: CliRoute = { meta: SHELL_META, Component: SettingsRoute };
