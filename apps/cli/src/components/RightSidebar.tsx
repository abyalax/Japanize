import { Box, Text, useInput } from 'ink';
import { useState } from 'react';
import type { Screen } from '../command/types.js';
import { PALETTE } from '../lib/theme.js';

const GROUPS: { title: string; items: { id: Screen; label: string; compact: string }[] }[] = [
  {
    title: 'Main',
    items: [
      { id: 'dashboard', label: 'Dashboard', compact: 'Home' },
      { id: 'words', label: 'Vocabulary', compact: 'Words' },
      { id: 'sentences', label: 'Sentences', compact: 'Sent.' },
      { id: 'kana', label: 'Kana Practice', compact: 'Kana' },
    ],
  },
  {
    title: 'Learning',
    items: [
      { id: 'kanji', label: 'Kanji', compact: 'Kanji' },
      { id: 'grammar', label: 'Grammar', compact: 'Grammar' },
      { id: 'review', label: 'Review', compact: 'Review' },
    ],
  },
  {
    title: 'Preferences',
    items: [
      { id: 'settings', label: 'Settings', compact: 'Settings' },
      { id: 'help', label: 'Help', compact: 'Help' },
    ],
  },
];
const ITEMS = GROUPS.flatMap((group) => group.items);

/**
 * Rows the grouped layout needs when every line is exactly one row (all Text below truncates instead of
 * wrapping): border 2 + title 1 + "Navigation" 1 + per group (marginTop 1 + title 1 + items) +
 * footer (marginTop 1 + 2 hint lines). = 22 with the current groups.
 */
export const SIDEBAR_GROUPED_MIN_HEIGHT = 2 + 2 + GROUPS.reduce((rows, group) => rows + 2 + group.items.length, 0) + 3;

export function RightSidebar({
  screen,
  width,
  height,
  onNavigate,
  onBlur,
  onOpenCommands,
  enabled,
}: {
  screen: Screen;
  width: number;
  height: number;
  onNavigate: (screen: Screen) => void;
  onBlur: () => void;
  onOpenCommands: () => void;
  enabled: boolean;
}) {
  const [cursor, setCursor] = useState(0);
  useInput(
    (input, key) => {
      if (input === '/' || input === ':') onOpenCommands();
      else if (key.upArrow) setCursor((i) => (i + ITEMS.length - 1) % ITEMS.length);
      else if (key.downArrow) setCursor((i) => (i + 1) % ITEMS.length);
      else if (key.return) onNavigate(ITEMS[cursor]?.id ?? 'dashboard');
      else if (key.escape) onBlur();
    },
    { isActive: enabled },
  );

  const compact = width < 23;
  const compactVertical = height < SIDEBAR_GROUPED_MIN_HEIGHT;
  return (
    // No fixed `height` on the box: `height` (a nominal rows - header - footer estimate) only picks the
    // layout. The box stretches to the height its parent really allocates, so its bottom border cannot be
    // clipped when the header wraps on a narrow terminal and the parent shrinks.
    <Box width={width} overflow="hidden" flexDirection="column" borderStyle="single" borderColor={PALETTE.muted} paddingX={1}>
      {!compactVertical && (
        <Text color={PALETTE.accent} bold wrap="truncate-end">
          和習 japanize
        </Text>
      )}
      {!compactVertical && (
        <Text color={PALETTE.muted} wrap="truncate-end">
          Navigation{enabled ? ' · focused' : ''}
        </Text>
      )}
      {compactVertical
        ? ITEMS.map((item) => {
            const selected = cursor === ITEMS.indexOf(item);
            const active =
              screen === item.id ||
              (item.id === 'grammar' && ['patterns', 'build', 'translate', 'gstats', 'pola'].includes(screen));
            return (
              <Text
                key={item.id}
                color={active ? PALETTE.accent : selected ? PALETTE.foreground : PALETTE.muted}
                bold={active || selected}
                wrap="truncate-end"
              >
                {selected ? '› ' : '  '}
                {compact ? item.compact : item.label}
                {active ? ' •' : ''}
              </Text>
            );
          })
        : GROUPS.map((group) => (
            <Box key={group.title} flexDirection="column" marginTop={1}>
              <Text color={PALETTE.muted} dimColor wrap="truncate-end">
                {group.title}
              </Text>
              {group.items.map((item) => {
                const selected = cursor === ITEMS.indexOf(item);
                const active =
                  screen === item.id ||
                  (item.id === 'grammar' && ['patterns', 'build', 'translate', 'gstats', 'pola'].includes(screen));
                return (
                  <Text
                    key={item.id}
                    color={active ? PALETTE.accent : selected ? PALETTE.foreground : PALETTE.muted}
                    bold={active || selected}
                    wrap="truncate-end"
                  >
                    {selected ? '› ' : '  '}
                    {compact ? item.compact : item.label}
                    {active ? ' •' : ''}
                  </Text>
                );
              })}
            </Box>
          ))}
      {!compactVertical && (
        <Box flexDirection="column" marginTop={1}>
          <Text color={PALETTE.muted} wrap="truncate-end">
            ↑↓ select · ↵ open
          </Text>
          <Text color={PALETTE.muted} wrap="truncate-end">
            Ctrl+↑ toggle sidebar
          </Text>
        </Box>
      )}
    </Box>
  );
}
