import { Box, Text, useInput } from 'ink';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import type { CliCtx } from '../../lib/commands.js';
import { registry } from '../../lib/commands.js';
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

// Reset state when PALETTE. opens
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
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [scrollOffset, setScrollOffset] = useState(0);

  // Reset state when PALETTE. opens
  useResetOnOpen(open, onChange);

  const suggestions = useMemo(() => registry.suggest(ctx, value), [value, ctx]);

  const selectedCommand = suggestions[selectedIndex] || null;

  useInput(
    (_, key) => {
      if (!open) return;
      if (key.escape) {
        onCancel();
        return;
      }
      if (key.tab && suggestions.length > 0) {
        const cmd = suggestions[selectedIndex];
        onChange(`/${cmd.path.join(' ')} `);
        setSelectedIndex(0);
        setScrollOffset(0);
        return;
      }
      if (key.upArrow) {
        setSelectedIndex((prev) => {
          const newIndex = prev > 0 ? prev - 1 : suggestions.length - 1;
          if (newIndex < scrollOffset) {
            setScrollOffset(newIndex);
          }
          return newIndex;
        });
        return;
      }
      if (key.downArrow) {
        setSelectedIndex((prev) => {
          const newIndex = prev < suggestions.length - 1 ? prev + 1 : 0;
          if (newIndex >= scrollOffset + 5) {
            setScrollOffset(newIndex - 4);
          }
          return newIndex;
        });
        return;
      }
    },
    { isActive: open },
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: <Reset selection when suggestions change>
  useEffect(() => {
    setSelectedIndex(0);
    setScrollOffset(0);
  }, [suggestions]);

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
        onSubmit={onSubmit}
        statusBarOnly
      />
    </Box>
  );
}
