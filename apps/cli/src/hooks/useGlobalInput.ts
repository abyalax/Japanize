import { useInput } from 'ink';
import type { Screen } from '../lib/commands';

export function useGlobalInput(
  screen: Screen,
  paletteOpen: boolean,
  capturing: boolean,
  setScreen: (screen: Screen) => void,
  setPaletteOpen: (open: boolean) => void,
) {
  useInput(
    (input, key) => {
      if (paletteOpen) {
        if (key.escape) {
          setPaletteOpen(false);
        }
        return;
      }
      if (capturing) {
        if (key.escape) setScreen('dashboard');
        return;
      }
      if (input === '/' || input === ':') {
        setPaletteOpen(true);
        return;
      }
      if (input === '?') {
        setScreen('help');
        return;
      }
      if (key.escape) {
        setScreen('dashboard');
      }
    },
    { isActive: screen !== 'quiz' && screen !== 'dashboard' },
  );
}
