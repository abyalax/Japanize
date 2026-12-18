import { DIRECTION_LABEL, MODE_LABEL, type Settings } from '@japanize/shared';
import { Box, Text } from 'ink';
import type React from 'react';
import { inkColors } from '../lib/theme.js';

export interface StatusBarProps {
  cardCount: number;
  lessonCount: number;
  dataDir: string | null;
  settings?: Settings;
}

/**
 * Status bar showing current session context.
 * Based on docs/ui/cli-ui-design-systems.md section 6.6
 * Shows: direction | lesson | mode | word count | command indicator
 */
export function StatusBar({
  cardCount,
  lessonCount: _lessonCount,
  dataDir: _dataDir,
  settings,
}: StatusBarProps): React.JSX.Element {
  const direction = settings?.direction ?? 'id-ja';
  const mode = settings?.mode ?? 'type';
  const lessons = settings?.lessons ?? 'all';

  return (
    <Box borderStyle="round" borderColor={inkColors.muted} paddingX={1} justifyContent="space-between">
      <Text>
        <Text color={inkColors.cyan}>{DIRECTION_LABEL[direction]}</Text>
        {'  \u2502  '}
        <Text>pelajaran {lessons === 'all' ? 'semua' : lessons}</Text>
        {'  \u2502  '}
        <Text color={inkColors.cyan}>{MODE_LABEL[mode]}</Text>
        {'  \u2502  '}
        <Text>{cardCount} kata</Text>
        {'  \u2502  '}
        <Text color={inkColors.warn}>/ perintah</Text>
      </Text>
    </Box>
  );
}
