import { SettingsScreen } from '../../screens/Settings.js';
import { useServices } from '../../shell/services.js';
import { type CliRoute, SHELL_META } from '../types.js';

function SettingsRoute() {
  const { app } = useServices();
  return <SettingsScreen db={app.db} />;
}

export const settingsRoute: CliRoute = { meta: SHELL_META, Component: SettingsRoute };
