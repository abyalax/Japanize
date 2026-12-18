import { Box, Text, useInput } from 'ink';
import TextInput from 'ink-text-input';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { registry } from '../lib/commands.js';

export interface CommandPaletteProps {
  onSubmit: (line: string) => void;
  onCancel: () => void;
}

/**
 * Input "/ perintah", dibuka dengan menekan "/" di Dashboard — analog prompt_toolkit REPL.
 * Based on docs/ui/cli-ui-design-systems.md section 5.3 and 6.4
 */
export function CommandPalette({ onSubmit, onCancel }: CommandPaletteProps): React.JSX.Element {
  const [value, setValue] = useState('/');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const allCommands = useMemo(() => registry.commands(), []);

  const suggestions = useMemo(() => {
    const input = value.replace(/^[/:]/, '').toLowerCase();
    if (!input) return allCommands.slice(0, 5);

    return allCommands
      .filter(
        (cmd) =>
          cmd.name.toLowerCase().includes(input) ||
          cmd.aliases.some((alias) => alias.toLowerCase().includes(input)) ||
          cmd.summary.toLowerCase().includes(input),
      )
      .slice(0, 5);
  }, [value, allCommands]);

  const selectedCommand = suggestions[selectedIndex] || null;

  useInput((input, key) => {
    if (key.escape) {
      onCancel();
      return;
    }
    if (key.tab && suggestions.length > 0) {
      const cmd = suggestions[selectedIndex];
      setValue(`/${cmd.name} `);
      setSelectedIndex(0);
      return;
    }
    if (key.upArrow) {
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
      return;
    }
    if (key.downArrow) {
      setSelectedIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
      return;
    }
  });

  // Reset selection when suggestions change
  // biome-ignore lint/correctness/useExhaustiveDependencies: <>
    useEffect(() => {
    setSelectedIndex(0);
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
            setValue('/');
            setSelectedIndex(0);
          }}
        />
        <Text dimColor> (Esc untuk batal, Tab untuk autocomplete)</Text>
      </Box>
      {suggestions.length > 0 && (
        <Box flexDirection="column" marginTop={1} paddingX={1} borderStyle="round" borderColor="blue">
          {suggestions.map((cmd, index) => (
            <Box key={cmd.name}>
              <Text>
                <Text color={index === selectedIndex ? 'white' : 'gray'}>
                  {index === selectedIndex ? '› ' : '  '}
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
          ))}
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
