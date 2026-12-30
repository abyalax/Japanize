import type { Navigator } from '@japanize/router';
import { type Key, useApp, useInput } from 'ink';
import type { TuiMeta } from '../router/types.js';
import { isWheelInput } from '../shared/lib/mouse.js';
import { hasFocusedTextInput } from '../shared/lib/textInputFocus.js';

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
  quizActive: boolean;
  /** true while the palette shows suggestions (they own ↑↓) */
  isSuggesting: () => boolean;
  viewport: { toTop(): void; scrollBy(lines: number): void };
}

const isPaletteTrigger = (input: string) => input === '/' || input === ':';

export function useShellKeys(options: ShellKeysOptions): void {
  const { meta, navigator, paletteOpen, setPaletteOpen, capturing, inputFocused, viewport } = options;
  const screenOwnsKeys = meta.keys === 'screen';
  const openPalette = () => {
    viewport.toTop();
    setPaletteOpen(true);
  };
  /** ↑↓ priority: palette suggestions, then a screen with ownsArrows, then the viewport. */
  const scrollWith = (up: boolean) => {
    const screenHasArrows = meta.ownsArrows && !paletteOpen;
    if (!options.sidebarFocused && (isWheelInput() || !options.isSuggesting()) && !screenHasArrows)
      viewport.scrollBy(up ? -1 : 1);
  };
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

  /** Shortcuts of an ordinary screen: palette, history and help. */
  const handleScreenKey = (input: string, key: Key) => {
    if (capturing) {
      if (key.escape) navigator.go('dashboard');
      return;
    }
    if (meta.ownsEscape && key.escape) return;
    // Skip the palette trigger while an input field is focused.
    if (inputFocused) return;
    if (isPaletteTrigger(input)) openPalette();
    else if (key.leftArrow && key.meta) navigator.back();
    else if (key.rightArrow && key.meta) navigator.forward();
    else if (input === '?') navigator.go('help');
    else if (key.escape) navigator.go('dashboard');
  };

  useInput((input, key) => {
    if (key.ctrl && key.upArrow) {
      if (!screenOwnsKeys) options.toggleSidebar();
      return;
    }
    if ((key.upArrow || key.downArrow) && !key.ctrl && !key.meta) return scrollWith(key.upArrow);
    if (options.sidebarFocused && key.escape && !screenOwnsKeys) return options.blurSidebar();
    // The dashboard keeps its command input mounted and focused; let that input own '/' and Escape
    // so reopening cannot consume the first character.
    if (meta.keys === 'palette') return;
    if (paletteOpen) {
      if (key.escape) setPaletteOpen(false);
      return;
    }
    // A quiz owns its keys; the shell only lends it the palette while questions remain.
    if (screenOwnsKeys) {
      if (isPaletteTrigger(input) && options.quizActive) openPalette();
      return;
    }
    handleScreenKey(input, key);
  });
}
