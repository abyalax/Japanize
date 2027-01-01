import type { Command } from '@japanize/shared';
import { useCallback } from 'react';
import type { CliCtx } from '../../../commands';

interface UseCommandPaletteSubmitOptions {
  screen: string;
  selectedCommand: Command<CliCtx>;
  selectedIndex: number;

  setValue: (value: string) => void;
  resetSuggestions: () => void;
  resetHistory: () => void;

  saveHistory: (line: string) => void;
  onSubmit: (line: string) => void;
}

export function useCommandPaletteSubmit({
  screen,
  selectedCommand,
  selectedIndex,
  setValue,
  resetSuggestions,
  resetHistory,
  saveHistory,
  onSubmit,
}: UseCommandPaletteSubmitOptions) {
  return useCallback(
    (line: string) => {
      const submitted = screen === 'dashboard' ? line : `/${line}`;

      const typedCommand = submitted.trim().replace(/^[/:]/, '').toLowerCase();

      const selectedPath = selectedCommand?.path.join(' ').toLowerCase();

      const runAsTyped = selectedCommand?.isOption && /\s$/.test(submitted) && selectedIndex === 0;

      if (
        !runAsTyped &&
        selectedCommand &&
        selectedPath &&
        typedCommand !== selectedPath &&
        selectedPath.startsWith(typedCommand)
      ) {
        setValue(`/${selectedCommand.path.join(' ')}`);
        resetSuggestions();
        return;
      }

      setValue(screen === 'dashboard' ? '' : '/');

      resetHistory();
      resetSuggestions();

      saveHistory(submitted);
      onSubmit(submitted);
    },
    [screen, selectedCommand, selectedIndex, setValue, resetSuggestions, resetHistory, saveHistory, onSubmit],
  );
}
