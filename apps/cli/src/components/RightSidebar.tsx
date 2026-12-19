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
  const compactVertical = height < 22;
  return (
    <Box
      width={width}
      height={height}
      overflow="hidden"
      flexDirection="column"
      borderStyle="single"
      borderColor={PALETTE.muted}
      paddingX={1}
    >
      {!compactVertical && (
        <Text color={PALETTE.accent} bold>
          和習 japanize
        </Text>
      )}
      {!compactVertical && <Text color={PALETTE.muted}>Navigation{enabled ? ' · focused' : ''}</Text>}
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
              >
                {selected ? '› ' : '  '}
                {compact ? item.compact : item.label}
                {active ? ' •' : ''}
              </Text>
            );
          })
        : GROUPS.map((group) => (
            <Box key={group.title} flexDirection="column" marginTop={1}>
              <Text color={PALETTE.muted} dimColor>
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
          <Text color={PALETTE.muted}>↑↓ select · ↵ open</Text>
          <Text color={PALETTE.muted}>{compact ? 'N focus · B toggle' : 'Ctrl+N focus · Ctrl+B toggle'}</Text>
        </Box>
      )}
    </Box>
  );
}
