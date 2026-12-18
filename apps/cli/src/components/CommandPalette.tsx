import { Box, Text, useInput } from 'ink';
import TextInput from 'ink-text-input';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import type { CliCtx } from '../lib/commands.js';
import { registry } from '../lib/commands.js';

export interface CommandPaletteProps {
  onSubmit: (line: string) => void;
  onCancel: () => void;
  open?: boolean;
  ctx: CliCtx;
}

/**
 * Input "/ perintah", dibuka dengan menekan "/" di Dashboard — analog prompt_toolkit REPL.
 * Based on docs/ui/cli-ui-design-systems.md section 5.3 and 6.4
 */
export function CommandPalette({ onSubmit, onCancel, open = true, ctx }: CommandPaletteProps): React.JSX.Element {
  const [value, setValue] = useState('/');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [scrollOffset, setScrollOffset] = useState(0);

  // Reset state when palette opens
  useEffect(() => {
    if (open) {
      setValue('/');
      setSelectedIndex(0);
      setScrollOffset(0);
    }
  }, [open]);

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

  useInput((_, key) => {
    if (key.escape) {
      onCancel();
      return;
    }
    if (key.tab && suggestions.length > 0) {
      const cmd = suggestions[selectedIndex];
      setValue(`/${cmd.name} `);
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
  });

  // Reset selection when suggestions change
  // biome-ignore lint/correctness/useExhaustiveDependencies: <>
  useEffect(() => {
    setSelectedIndex(0);
    setScrollOffset(0);
  }, [suggestions]);

  return (
    <Box flexDirection="column">
      <Box borderStyle="round" borderColor="blue" paddingX={1}>
        <Text color="blue">{'\u276F '}</Text>
        <TextInput
          value={value}
          onChange={setValue}
          onSubmit={(line) => {
            onSubmit(line);
          }}
        />
        <Text dimColor> (Esc untuk batal, Tab untuk autocomplete)</Text>
      </Box>
      {suggestions.length > 0 && (
        <Box flexDirection="column" marginTop={1} paddingX={1} borderStyle="round" borderColor="blue">
          {suggestions.slice(scrollOffset, scrollOffset + 10).map((cmd, index) => {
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
