import { Help } from '../../app/screens/Help.js';
import { useServices } from '../../shell/services.js';
import { useScreenSummary } from '../../shell/transcript.js';
import { type CliRoute, SHELL_META } from '../types.js';

function HelpRoute() {
  useServices(); // re-render with the shell (theme changes)
  useScreenSummary(['Daftar perintah']);
  return <Help />;
}

export const helpRoute: CliRoute = { meta: SHELL_META, Component: HelpRoute };
