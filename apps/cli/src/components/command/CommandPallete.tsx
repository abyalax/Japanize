import os from 'node:os';
import { Box, Text, useInput } from 'ink';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { type CliCtx, registry } from '../../commands';
import { useSuggestionNav } from '../../hooks/useSuggestionNav';
import { addHistory, loadHistory } from '../../shared/lib/commandHistory';
import { isWheelInput } from '../../shared/lib/mouse';
import { PALETTE } from '../../shared/lib/theme';
import { TextInput } from '../ui/input/TextInput';
import { CommandSuggestions } from './CommandSuggestions';

export interface CommandPaletteProps {
  onSubmit: (line: string) => void;
  onCancel: () => void;
  open?: boolean;
  /** false = keys go elsewhere (the sidebar has focus). */
  focused?: boolean;
  ctx: CliCtx;
  screen?: string;
  /** the person typed, so the palette should be in view */
  onType?: () => void;
  /** true while a suggestion list is shown, which then owns ↑↓ */
  onSuggesting?: (suggesting: boolean) => void;
}

/**
 * Input "/ perintah", selalu di atas area gulir; fokus dengan "/" — analog prompt_toolkit REPL.
 * Based on docs/ui/cli-ui-design-systems.md section 5.3 and 6.4
 * Shows system info prompt when idle, and command suggestions when typing.
 */
// biome-ignore lint/complexity/noExcessiveLinesPerFunction: Command palette requires complex state management for cohesion; splitting would degrade maintainability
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
  const [time, setTime] = useState(new Date());
  const [history, setHistory] = useState(() => (ctx.app.db ? loadHistory(ctx.app.db) : []));
  const [historyIndex, setHistoryIndex] = useState<number | null>(null);
  const [historyDraft, setHistoryDraft] = useState('');
  const inQuiz = ctx.quiz?.current.isQuizActive() ?? false;
  const suggestions = useMemo(() => registry.suggest(ctx, value), [value, ctx]);
  const nav = useSuggestionNav(suggestions);
  const { selectedIndex, scrollOffset, selected: selectedCommand } = nav;

  // Update time every second, only while the palette is open (an idle screen must not redraw).
  useEffect(() => {
    if (!open) return;
    setTime(new Date());
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, [open]);

  // Reset state when palette opens - auto-add "/" prefix on non-dashboard screens
  useEffect(() => {
    if (open) {
      setValue(screen === 'dashboard' ? '' : '/');
      setHistoryIndex(null);
      nav.reset();
    } else {
      setValue('');
    }
  }, [open, nav.reset, screen]);

  useInput(
    (_, key) => {
      if (key.escape) {
        // Esc pertama menghapus teks (saran ikut hilang); Esc saat kosong membatalkan palette.
        // On dashboard, always clear to empty, never call onCancel (palette is always visible)
        if (screen === 'dashboard') {
          setValue('');
          nav.reset();
          return;
        } else if (value.length > 1) {
          setValue('/');
          nav.reset();
          return;
        } else {
          // Non-dashboard screen with just "/" - close palette by calling onCancel
          // Don't consume this Esc - let it bubble to shell for navigation
          setValue('/');
          nav.reset();
          onCancel();
          // Don't return - let Esc bubble to shell for navigation
        }
      }
      if (key.upArrow || key.downArrow) {
        // Roda mouse/touchpad menggulung layar, tidak membuka riwayat.
        if (isWheelInput()) return;
        const atEmptyPrompt = screen === 'dashboard' ? value === '' : value === '/';
        if (!inQuiz && history.length > 0 && (atEmptyPrompt || historyIndex !== null)) {
          if (historyIndex === null && key.upArrow) {
            setHistoryDraft(value);
            const index = history.length - 1;
            setHistoryIndex(index);
            setValue(history[index] ?? '');
            return;
          }
          if (historyIndex === null && key.downArrow) return;
          if (historyIndex !== null && key.upArrow) {
            const index = Math.max(0, historyIndex - 1);
            setHistoryIndex(index);
            setValue(history[index] ?? '');
            return;
          }
          if (historyIndex !== null && key.downArrow) {
            if (historyIndex < history.length - 1) {
              const index = historyIndex + 1;
              setHistoryIndex(index);
              setValue(history[index] ?? '');
            } else {
              setHistoryIndex(null);
              setValue(historyDraft);
            }
            return;
          }
        }
      }
      if (suggestions.length > 0) nav.handleKey(key, setValue);
    },
    { isActive: focused },
  );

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

  const hasInput = screen === 'dashboard' ? value.length > 0 : value.length > 1;
  const showHint = screen === 'dashboard' ? value.length === 0 : value.length <= 1;
  const atEmptyPrompt = screen === 'dashboard' ? value === '' : value === '/';

  const suggesting = focused && ((hasInput && suggestions.length > 0) || historyIndex !== null);
  useEffect(() => {
    onSuggesting?.(suggesting || (focused && !inQuiz && atEmptyPrompt && history.length > 0));
  }, [suggesting, focused, inQuiz, atEmptyPrompt, history.length, onSuggesting]);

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
            focus={focused}
            value={screen === 'dashboard' ? value : value.slice(1)}
            onChange={(v) => {
              onType?.();
              setHistoryIndex(null);
              setValue(screen === 'dashboard' ? v : `/${v}`);
            }}
            onSubmit={(line) => {
              const submitted = screen === 'dashboard' ? line : `/${line}`;
              const typedCommand = submitted.trim().replace(/^[/:]/, '').toLowerCase();
              const selectedPath = selectedCommand?.path.join(' ').toLowerCase();
              // If a suggestion is shown and the typed command is a prefix (fuzzy match),
              // autocomplete to the full command without executing
              // "/kalimat " + Enter tetap menjalankan perintah, kecuali pengguna memilih opsi lain.
              const runAsTyped = selectedCommand?.isOption && /\s$/.test(submitted) && selectedIndex === 0;
              if (
                !runAsTyped &&
                selectedCommand &&
                selectedPath &&
                typedCommand !== selectedPath &&
                selectedPath.startsWith(typedCommand)
              ) {
                setValue(`/${selectedCommand.path.join(' ')}`);
                nav.reset();
                return;
              }
              // Prompt kosong lagi setelah perintah dikirim (dashboard tetap terbuka).
              setValue(screen === 'dashboard' ? '' : '/');
              setHistoryIndex(null);
              nav.reset();
              if (!inQuiz && ctx.app.db) setHistory(addHistory(ctx.app.db, submitted));
              onSubmit(submitted);
            }}
          />
          <Text dimColor>{focused && showHint && ' (Esc untuk batal, Tab untuk autocomplete)'}</Text>
        </Box>
      </Box>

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
