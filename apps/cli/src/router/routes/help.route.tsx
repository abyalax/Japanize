import { Help } from '../../app/screens/Help.js';
import { useServices } from '../../shell/services.js';
import { useScreenSummary } from '../../shell/transcript.js';
import { type CliRoute, SHELL_META } from '../types.js';

function HelpRoute() {
  const { settings } = useServices();
  useScreenSummary(['Daftar perintah']);
  return <Help locale={settings.locale} />;
}

export const helpRoute: CliRoute = { meta: SHELL_META, Component: HelpRoute };
