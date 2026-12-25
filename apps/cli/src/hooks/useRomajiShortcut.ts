import { useInput } from 'ink';

/** Ctrl+R toggles whether romaji is shown anywhere in the TUI. */
export function useRomajiShortcut(onToggle: () => void): void {
  useInput((input, key) => {
    if (key.ctrl && input.toLowerCase() === 'r') onToggle();
  });
}
