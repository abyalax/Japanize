import { useApp, useInput } from 'ink';
import type { Screen } from '../command';
import { hasFocusedTextInput } from '../lib/textInputFocus.js';

function handleCopyShortcut(input: string, ctrl: boolean, exit: () => void): boolean {
  if (!ctrl || input.toLowerCase() !== 'c') return false;
  if (!hasFocusedTextInput()) exit();
  return true;
}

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
  inputFocused: boolean = false,
) {
  const { exit } = useApp();
  useInput(
    (input, key) => {
      handleCopyShortcut(input, key.ctrl, exit);
      // Ctrl+Shift+F is indistinguishable from Ctrl+F in a terminal, so Ctrl+F opens global search.
      // The words screen keeps its own Ctrl+F (per-lesson search), so the global shortcut skips it.
      if (key.ctrl && input.toLowerCase() === 'f' && !capturing && screen !== 'search' && screen !== 'words') {
        setPaletteOpen(false);
        setScreen('search');
      }
    },
    { isActive: true },
  );

  useInput(
    (input, key) => {
      if (key.ctrl && key.upArrow) {
        toggleSidebar();
        return;
      }
      if (sidebarFocused && key.escape) {
        blurSidebar();
        return;
      }
      // Dashboard keeps its command input mounted and focused; let that input
      // own '/' and Escape so reopening cannot consume the first character.
      // The '/' prefix is now auto-added by CommandPalette when it opens.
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
      // Layar Learn menangani Esc sendiri (satu langkah mundur di alur belajar, dari peta baru ke dashboard).
      if (screen === 'learn' && key.escape) return;
      // Skip command palette trigger when an input field is focused
      if (inputFocused) return;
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
