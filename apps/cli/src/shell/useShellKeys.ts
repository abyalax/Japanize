import type { Navigator } from '@japanize/router';
import { useApp, useInput } from 'ink';
import { hasFocusedTextInput } from '../lib/textInputFocus.js';
import type { TuiMeta } from '../router/types.js';

export interface ShellKeysOptions {
  meta: TuiMeta;
  navigator: Navigator;
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
  capturing: boolean;
  inputFocused: boolean;
  sidebarFocused: boolean;
  blurSidebar: () => void;
  toggleSidebar: () => void;
}

export function useShellKeys(options: ShellKeysOptions): void {
  const { meta, navigator, paletteOpen, setPaletteOpen, capturing, inputFocused } = options;
  const { exit } = useApp();

  useInput((input, key) => {
    if (!key.ctrl) return;
    if (input.toLowerCase() === 'c' && !hasFocusedTextInput()) exit();
    // Ctrl+Shift+F is indistinguishable from Ctrl+F in a terminal, so Ctrl+F opens global search.
    // Screens with their own Ctrl+F (ownsCtrlF) keep it.
    if (input.toLowerCase() === 'f' && !capturing && !meta.ownsCtrlF) {
      setPaletteOpen(false);
      navigator.go('search');
    }
  });

  useInput(
    (input, key) => {
      if (key.ctrl && key.upArrow) return options.toggleSidebar();
      if (options.sidebarFocused && key.escape) return options.blurSidebar();
      // The dashboard keeps its command input mounted and focused; let that input own '/' and Escape
      // so reopening cannot consume the first character.
      if (meta.keys === 'palette') return;
      if (paletteOpen) {
        if (key.escape) setPaletteOpen(false);
        return;
      }
      if (capturing) {
        if (key.escape) navigator.go('dashboard');
        return;
      }
      if (meta.ownsEscape && key.escape) return;
      // Skip the palette trigger while an input field is focused.
      if (inputFocused) return;
      if (input === '/' || input === ':') setPaletteOpen(true);
      else if (key.leftArrow && key.meta) navigator.back();
      else if (key.rightArrow && key.meta) navigator.forward();
      else if (input === '?') navigator.go('help');
      else if (key.escape) navigator.go('dashboard');
    },
    { isActive: meta.keys !== 'screen' },
  );
}
