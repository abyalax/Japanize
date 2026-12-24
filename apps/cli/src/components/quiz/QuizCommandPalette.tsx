import { Box, Text, useInput } from 'ink';
import type React from 'react';
import { useEffect, useMemo } from 'react';
import { type CliCtx, registry } from '../../command';
import { useSuggestionNav } from '../../hooks/useSuggestionNav.js';
import { PALETTE } from '../../lib/theme.js';
import { AnchoredPrompt } from '../AnchoredPrompt.js';
import { CommandSuggestions } from '../command/CommandSuggestions.js';

export interface QuizCommandPaletteProps {
  open: boolean;
  value: string;
  label: string;
  ctx: CliCtx;
  onChange: (v: string) => void;
  onSubmit: (line: string) => void;
  onCancel: () => void;
}

// Reset state when PALETTE. opens - auto-add "/" prefix
function useResetOnOpen(open: boolean, onChange: (v: string) => void) {
  useEffect(() => {
    if (open) {
      onChange('/');
    }
  }, [open, onChange]);
}

export function QuizCommandPalette({
  open,
  value,
  label,
  onChange,
  onSubmit,
  onCancel,
  ctx,
}: QuizCommandPaletteProps): React.JSX.Element {
  // Reset state when PALETTE. opens
  useResetOnOpen(open, onChange);

  const suggestions = useMemo(() => registry.suggest(ctx, value), [value, ctx]);
  const { selectedIndex, scrollOffset, selected: selectedCommand, handleKey } = useSuggestionNav(suggestions);

  useInput(
    (_, key) => {
      if (!open) return;
      if (key.escape) {
        onCancel();
        return;
      }
      handleKey(key, onChange);
    },
    { isActive: open },
  );

  if (!open) return <></>;

  return (
    <Box flexDirection="column">
      <Box paddingX={1}>
        <Text dimColor> (Esc untuk batal, Tab untuk autocomplete)</Text>
      </Box>
      {selectedCommand && (
        <Box paddingX={1}>
          <Text color={PALETTE.accent}>{selectedCommand.usage}</Text>
        </Box>
      )}
      {suggestions.length > 0 && (
        <CommandSuggestions suggestions={suggestions} selectedIndex={selectedIndex} scrollOffset={scrollOffset} />
      )}
      <AnchoredPrompt
        prefix={`${label} \u276F `}
        value={value.slice(1)}
        onChange={(v) => onChange(`/${v}`)}
        onSubmit={(line) => {
          const typedCommand = line.trim().replace(/^[/:]/, '').toLowerCase();
          const selectedPath = selectedCommand?.path.join(' ').toLowerCase();
          if (selectedCommand && typedCommand !== selectedPath && !typedCommand.startsWith(`${selectedPath} `)) {
            onChange(`/${selectedCommand.path.join(' ')}`);
            return;
          }
          onSubmit(line);
        }}
        statusBarOnly
        trailingLines={2}
      />
    </Box>
  );
}
