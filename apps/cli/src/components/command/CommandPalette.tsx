import os from 'node:os';
import { Box, Text, useInput } from 'ink';
import TextInput from 'ink-text-input';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { registry } from '../../command/registry.js';
import type { CliCtx } from '../../command/types.js';
import { PALETTE } from '../../lib/theme.js';
import { CommandSuggestions } from './CommandSuggestions.js';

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

  useInput((input, key) => {
    // The dashboard prompt is permanently mounted, so the opening slash can
    // arrive here before Ink's TextInput has been updated. Treat it as the
    // command prefix instead of retaining it as part of the command text.
    if (screen === 'dashboard' && input === '/' && value.length === 0) return;
    if (key.escape) {
      // Esc pertama menghapus teks (saran ikut hilang); Esc saat kosong membatalkan palette.
      if (value.length > 0) {
        setValue('');
        setSelectedIndex(0);
        setScrollOffset(0);
      } else {
        onCancel();
      }
      return;
    }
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
        <Text color={PALETTE.orange}>
          <Text color={PALETTE.muted}>╭─ </Text>
          {'\uF017 '}
          {timeStr}
          <Text color={PALETTE.muted}>{' | '}</Text>
          {'\uF073 '}
          {dateStr}
          {' \uF101 '}
          {monthName}
          <Text bold>{' \u003A '}</Text>
          {dayName}
          {' \uF105'}
        </Text>
        <Text color={PALETTE.foreground}>
          <Text color={PALETTE.muted}>{'\u2502  '}</Text>
          {'\uF007 '}
          {username}
          <Text color={PALETTE.muted}>{' | '}</Text>
          {'\uE316 '}
          {hostname}
        </Text>
        <Text color={PALETTE.green}>
          <Text color={PALETTE.muted}>{'\u2502  '}</Text>
          {'\uF015 '}
          {'\uF061 '}
          {navPath}
        </Text>
        <Box>
          <Text color={PALETTE.muted}>╰─❯ </Text>
          <TextInput
            value={value}
            onChange={setValue}
            onSubmit={(line) => {
              // Prompt kosong lagi setelah perintah dikirim (dashboard tetap terbuka).
              setValue('');
              setSelectedIndex(0);
              setScrollOffset(0);
              onSubmit(line);
            }}
          />
          <Text dimColor>{!hasInput && ' (Esc untuk batal, Tab untuk autocomplete)'}</Text>
        </Box>
      </Box>

      {/* Suggestions when typing */}
      {hasInput && suggestions.length > 0 && (
        <CommandSuggestions suggestions={suggestions} selectedIndex={selectedIndex} scrollOffset={scrollOffset} />
      )}
      {hasInput && selectedCommand && (
        <Box paddingX={1} marginTop={1}>
          <Text color={PALETTE.accent}>{selectedCommand.usage}</Text>
        </Box>
      )}
    </Box>
  );
}
