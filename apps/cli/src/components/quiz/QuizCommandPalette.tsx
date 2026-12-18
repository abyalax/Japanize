import { Box, Text, useInput } from 'ink';
import TextInput from 'ink-text-input';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import type { CliCtx } from '../../lib/commands.js';
import { registry } from '../../lib/commands.js';

export interface QuizCommandPaletteProps {
  open: boolean;
  value: string;
  onChange: (v: string) => void;
  onSubmit: (line: string) => void;
  onCancel: () => void;
  ctx: CliCtx;
}

// Reset state when palette opens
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
  onChange,
  onSubmit,
  onCancel,
  ctx,
}: QuizCommandPaletteProps): React.JSX.Element {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [scrollOffset, setScrollOffset] = useState(0);

  // Reset state when palette opens
  useResetOnOpen(open, onChange);

  const allCommands = useMemo(() => registry.filteredCommands(ctx), [ctx]);

  const suggestions = useMemo(() => {
    const input = value.replace(/^[/:]/, '').toLowerCase();
    if (!input) return allCommands;
    return allCommands.filter(
      (cmd) =>
        cmd.name.toLowerCase().includes(input) ||
        cmd.aliases.some((alias) => alias.toLowerCase().includes(input)) ||
        cmd.summary.toLowerCase().includes(input),
    );
  }, [value, allCommands]);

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
        onChange(`/${cmd.name} `);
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
    <Box flexDirection="column" marginTop={1}>
      <Box borderStyle="round" borderColor="blue" paddingX={1}>
        <Text color="blue">{'\u276F '}</Text>
        <TextInput value={value} onChange={onChange} onSubmit={onSubmit} showCursor={false} />
        <Text dimColor> (Esc untuk batal, Tab untuk autocomplete)</Text>
      </Box>
      {suggestions.length > 0 && (
        <Box flexDirection="column" marginTop={1} paddingX={1} borderStyle="round" borderColor="blue">
          {suggestions.slice(scrollOffset, scrollOffset + 5).map((cmd, index) => {
            const actualIndex = scrollOffset + index;
            return (
              <Box key={cmd.name}>
                <Text>
                  <Text color={actualIndex === selectedIndex ? 'white' : 'gray'}>
                    {actualIndex === selectedIndex ? '› ' : '  '}
                  </Text>
                  <Text bold color="yellow">
                    /{cmd.name}
                  </Text>
                  {cmd.aliases.length > 0 && (
                    <Text color="gray">
                      {' ('}
                      {cmd.aliases.join(', ')}
                      {')'}
                    </Text>
                  )}
                </Text>
                <Text dimColor> — {cmd.summary}</Text>
              </Box>
            );
          })}
          {suggestions.length > 5 && (
            <Text dimColor color="gray">
              {scrollOffset > 0 && '▲ '}
              {scrollOffset + 5 < suggestions.length && '▼'}
              {` (${scrollOffset + 1}-${Math.min(scrollOffset + 5, suggestions.length)}/${suggestions.length})`}
            </Text>
          )}
        </Box>
      )}
      {selectedCommand && (
        <Box paddingX={1} marginTop={1}>
          <Text color="cyan">{selectedCommand.usage}</Text>
        </Box>
      )}
    </Box>
  );
}
