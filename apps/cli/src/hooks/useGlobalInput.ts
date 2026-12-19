import { useInput } from 'ink';
import type { Screen } from '../command';

export function useGlobalInput(
  screen: Screen,
  paletteOpen: boolean,
  capturing: boolean,
  setScreen: (screen: Screen) => void,
  setPaletteOpen: (open: boolean) => void,
  goBack: () => void,
  goForward: () => void,
  toggleSidebar: () => void,
  sidebarFocused: boolean,
  blurSidebar: () => void,
  focusSidebar: () => void,
) {
  useInput(
    (input, key) => {
      if (key.ctrl && (input === 'b' || input === '\u0002')) {
        toggleSidebar();
        return;
      }
      if (key.ctrl && (input === 'n' || input === '\u000e')) {
        focusSidebar();
        return;
      }
      if (sidebarFocused && key.escape) {
        blurSidebar();
        return;
      }
      // Dashboard keeps its command input mounted and focused; let that input
      // own '/' and Escape so reopening cannot consume the first character.
      if (screen === 'dashboard') return;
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
      if (key.leftArrow && key.meta) {
        goBack();
        return;
      }
      if (key.rightArrow && key.meta) {
        goForward();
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
    { isActive: screen !== 'quiz' },
  );
}
