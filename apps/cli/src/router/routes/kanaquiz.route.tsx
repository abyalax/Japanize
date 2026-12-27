import { KanaQuiz } from '../../components/kana/KanaQuiz.js';
import { useServices } from '../../shell/services.js';
import { useScreenSummary } from '../../shell/transcript.js';
import { type CliRoute, SHELL_META } from '../types.js';

function KanaQuizRoute() {
  const { settings, setScreen, setInputFocused } = useServices();
  useScreenSummary(['Latihan kana']);
  return <KanaQuiz hideRomaji={settings.hideRomaji} onClose={() => setScreen('dashboard')} setInputFocused={setInputFocused} />;
}

export const kanaquizRoute: CliRoute = { meta: SHELL_META, Component: KanaQuizRoute };
