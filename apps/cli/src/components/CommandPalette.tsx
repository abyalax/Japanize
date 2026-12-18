import { Box, Text, useInput, useStdout } from 'ink';
import TextInput from 'ink-text-input';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import os from 'node:os';
import type { CliCtx } from '../lib/commands.js';
import { registry } from '../lib/commands.js';
import { inkColors } from '../lib/theme.js';

export interface CommandPaletteProps {
  onSubmit: (line: string) => void;
  onCancel: () => void;
  open?: boolean;
  ctx: CliCtx;
  screen?: string;
}

/**
 * Input "/ perintah", dibuka dengan menekan "/" di Dashboard — analog prompt_toolkit REPL.
 * Based on docs/ui/cli-ui-design-systems.md section 5.3 and 6.4
 * Shows system info prompt when idle, and command suggestions when typing.
 */
export function CommandPalette({
  onSubmit,
  onCancel,
  open = true,
  ctx,
  screen = 'dashboard',
}: CommandPaletteProps): React.JSX.Element {
  const [value, setValue] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [scrollOffset, setScrollOffset] = useState(0);
  const [time, setTime] = useState(new Date());
  const { stdout } = useStdout();

  // Update time every second
  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  // Reset state when palette opens
  useEffect(() => {
    if (open) {
      setValue('');
      setSelectedIndex(0);
      setScrollOffset(0);
    }
  }, [open]);

  const suggestions = useMemo(() => registry.suggest(ctx, value), [value, ctx]);

  const selectedCommand = suggestions[selectedIndex] || null;

  useInput((_, key) => {
    if (key.tab && suggestions.length > 0) {
      const cmd = suggestions[selectedIndex];
      setValue(`/${cmd.path.join(' ')} `);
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

  // Get system info
  const navPath = screen === 'dashboard' ? 'japanize' : `japanize \uF061 ${screen}`;
  const username = os.userInfo().username;
  const hostname = os.hostname();

  // Format time
  const hours = time.getHours();
  const minutes = time.getMinutes().toString().padStart(2, '0');
  const seconds = time.getSeconds().toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const displayHours = hours % 12 || 12;
  const timeStr = `${displayHours}:${minutes}:${seconds} ${ampm}`;

  // Format date
  const month = (time.getMonth() + 1).toString().padStart(2, '0');
  const day = time.getDate().toString().padStart(2, '0');
  const year = time.getFullYear().toString().slice(-2);
  const monthName = time.toLocaleString('en-US', { month: 'long' });
  const dayName = time.toLocaleString('en-US', { weekday: 'long' });
  const dateStr = `${month}/${day}/${year}`;

  const hasInput = value.length > 0;

  return (
    <Box flexDirection="column">
      {/* Info box */}
      <Box flexDirection="column">
        <Text color={inkColors.muted}>
          {'\u2554\u2500 '}
          {'\uF017 '}
          {timeStr}
          {' | '}
          {'\uF073 '}
          {dateStr}
          {' \uF101 '}
          {monthName}
          {' \uF054 '}
          {dayName}
          {' \uF105'}
        </Text>
        <Text color={inkColors.muted}>
          {'\u2502  '}
          {'\uF007 '}
          {username}
          {' | '}
          {'\uE316 '}
          {hostname}
        </Text>
        <Text color={inkColors.muted}>
          {'\u2502  '}
          {'\uF015 '}
          {'\uF061 '}
          {navPath}
        </Text>
        <Box>
          <Text color={inkColors.muted}>{'\u255A\u2500'}❯ / </Text>
          <TextInput
            value={value}
            onChange={setValue}
            onSubmit={(line) => {
              onSubmit(line);
            }}
          />
          <Text dimColor>{!hasInput && ' (Esc untuk batal, Tab untuk autocomplete)'}</Text>
        </Box>
      </Box>

      {/* Suggestions when typing */}
      {hasInput && suggestions.length > 0 && (
        <Box flexDirection="column" marginTop={1} paddingX={1}>
          {suggestions.slice(scrollOffset, scrollOffset + 10).map((cmd, index) => {
            const actualIndex = scrollOffset + index;
            return (
              <Box key={cmd.path.join(' ')}>
                <Text>
                  <Text color={actualIndex === selectedIndex ? 'white' : inkColors.muted}>
                    {actualIndex === selectedIndex ? '› ' : '  '}
                  </Text>
                  <Text bold color="yellow">
                    /{cmd.path.join(' ')}
                  </Text>
                  {cmd.aliases.length > 0 && (
                    <Text color={inkColors.muted}>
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
            <Text dimColor color={inkColors.muted}>
              {scrollOffset > 0 && '▲ '}
              {scrollOffset + 5 < suggestions.length && '▼'}
              {` (${scrollOffset + 1}-${Math.min(scrollOffset + 5, suggestions.length)}/${suggestions.length})`}
            </Text>
          )}
        </Box>
      )}
      {hasInput && selectedCommand && (
        <Box paddingX={1} marginTop={1}>
          <Text color={inkColors.cyan}>{selectedCommand.usage}</Text>
        </Box>
      )}
    </Box>
  );
}
