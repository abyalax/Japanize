import type { Key } from 'ink';
import { useInput } from 'ink';
import { useCallback } from 'react';
import { isWheelInput } from '../../../shared/lib/mouse';

interface UseCommandPaletteKeyboardOptions {
  focused: boolean;
  screen: string;
  value: string;
  inQuiz: boolean;
  historyLength: number;
  historyIndex: number | null;

  setValue: (value: string) => void;
  resetSuggestions: () => void;

  navigateHistory: (direction: 'up' | 'down', value: string, setValue: (value: string) => void) => boolean;

  handleSuggestionKey: (key: Key) => void;
  onCancel: () => void;
}

export function useCommandPaletteKeyboard({
  focused,
  screen,
  value,
  inQuiz,
  historyLength,
  historyIndex,
  setValue,
  resetSuggestions,
  navigateHistory,
  handleSuggestionKey,
  onCancel,
}: UseCommandPaletteKeyboardOptions) {
  const isDashboard = screen === 'dashboard';

  const atEmptyPrompt = isDashboard ? value === '' : value === '/';

  const handleKey = useCallback(
    (_: string, key: Key) => {
      if (key.escape) {
        if (isDashboard) {
          setValue('');
          resetSuggestions();
          return;
        }

        if (value.length > 1) {
          setValue('/');
          resetSuggestions();
          return;
        }

        setValue('/');
        resetSuggestions();
        onCancel();
      }

      if (key.upArrow || key.downArrow) {
        if (isWheelInput()) return;

        if (!inQuiz && historyLength > 0 && (atEmptyPrompt || historyIndex !== null)) {
          const direction = key.upArrow ? 'up' : 'down';
          if (navigateHistory(direction, value, setValue)) return;
        }
      }

      handleSuggestionKey(key);
    },
    [
      isDashboard,
      value,
      inQuiz,
      historyLength,
      historyIndex,
      atEmptyPrompt,
      setValue,
      resetSuggestions,
      navigateHistory,
      handleSuggestionKey,
      onCancel,
    ],
  );

  useInput(handleKey, { isActive: focused });
}
