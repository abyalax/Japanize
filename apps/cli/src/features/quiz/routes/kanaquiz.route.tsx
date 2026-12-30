import { type CliRoute, SHELL_META } from '../../../router/types';
import { useServices } from '../../../shell/services';
import { useScreenSummary } from '../../../shell/transcript';
import { takeKanaReturn } from '../../kana/returnTo.js';
import { KanaQuiz } from '../../kana/screens/KanaQuiz';

function KanaQuizRoute() {
  const { settings, setScreen, setInputFocused } = useServices();
  useScreenSummary(['Latihan kana']);
  return (
    <KanaQuiz hideRomaji={settings.hideRomaji} onClose={() => setScreen(takeKanaReturn())} setInputFocused={setInputFocused} />
  );
}

export const kanaquizRoute: CliRoute = { meta: SHELL_META, Component: KanaQuizRoute };
