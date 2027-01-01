import { Box, Text } from 'ink';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { type CliCtx, registry } from '../../commands';
import { useSuggestionNav } from '../../hooks/useSuggestionNav';
import { useSystemInfo } from '../../hooks/useSystemInfo';
import { PALETTE } from '../../shared/lib/theme';
import { CommandPaletteHeader } from './CommandPalleteHeader';
import { CommandPaletteInput } from './CommandPalleteInput';
import { CommandSuggestions } from './CommandSuggestions';
import { useCommandHistory } from './hooks/useCommandHistory';
import { useCommandPaletteKeyboard } from './hooks/useCommandPalleteKeyboard';
import { useCommandPaletteSubmit } from './hooks/useCommandPalleteSubmit';

export interface CommandPaletteProps {
  onSubmit: (line: string) => void;
  onCancel: () => void;
  open?: boolean;
  focused?: boolean;
  ctx: CliCtx;
  screen?: string;
  onType?: () => void;
  onSuggesting?: (suggesting: boolean) => void;
}

export function CommandPalette({
  onSubmit,
  onCancel,
  open = true,
  focused = true,
  ctx,
  screen = 'dashboard',
  onType,
  onSuggesting,
}: CommandPaletteProps): React.JSX.Element {
  const [value, setValue] = useState('');
  const inQuiz = ctx.quiz?.current.isQuizActive() ?? false;
  const suggestions = useMemo(() => registry.suggest(ctx, value), [ctx, value]);
  const nav = useSuggestionNav(suggestions);
  const history = useCommandHistory({ ctx, inQuiz });
  const systemInfo = useSystemInfo(open);

  const hasInput = screen === 'dashboard' ? value.length > 0 : value.length > 1;
  const showHint = screen === 'dashboard' ? value.length === 0 : value.length <= 1;
  const atEmptyPrompt = screen === 'dashboard' ? value === '' : value === '/';

  // Palette lifecycle
  useEffect(() => {
    if (open) {
      setValue(screen === 'dashboard' ? '' : '/');
      history.reset();
      nav.reset();
    } else {
      setValue('');
    }
  }, [open, screen, history.reset, nav.reset]);

  // Keyboard interactions
  useCommandPaletteKeyboard({
    focused,
    screen,
    value,
    inQuiz,
    historyLength: history.history.length,
    historyIndex: history.historyIndex,
    setValue,
    resetSuggestions: nav.reset,
    navigateHistory: history.navigate,
    handleSuggestionKey: (key) => {
      if (suggestions.length > 0) {
        nav.handleKey(key, setValue);
      }
    },
    onCancel,
  });

  // Submission
  const handleSubmit = useCommandPaletteSubmit({
    screen,
    selectedCommand: nav.selected,
    selectedIndex: nav.selectedIndex,
    setValue,
    resetSuggestions: nav.reset,
    resetHistory: history.reset,
    saveHistory: history.save,
    onSubmit,
  });

  // Suggestion visibility
  const suggesting = focused && ((hasInput && suggestions.length > 0) || history.historyIndex !== null);

  useEffect(() => {
    onSuggesting?.(suggesting || (focused && !inQuiz && atEmptyPrompt && history.history.length > 0));
  }, [suggesting, focused, inQuiz, atEmptyPrompt, history.history.length, onSuggesting]);

  return (
    <Box flexDirection="column">
      <CommandPaletteHeader {...systemInfo} screen={screen} />

      <CommandPaletteInput
        focused={focused}
        value={screen === 'dashboard' ? value : value.slice(1)}
        showHint={showHint}
        onChange={(v) => {
          onType?.();
          history.reset();
          setValue(screen === 'dashboard' ? v : `/${v}`);
        }}
        onSubmit={handleSubmit}
      />

      {hasInput && suggestions.length > 0 && (
        <CommandSuggestions suggestions={suggestions} selectedIndex={nav.selectedIndex} scrollOffset={nav.scrollOffset} />
      )}

      {hasInput && nav.selected && (
        <Box paddingX={1} marginTop={1}>
          <Text color={PALETTE.accent}>{nav.selected.usage}</Text>
        </Box>
      )}
    </Box>
  );
}
