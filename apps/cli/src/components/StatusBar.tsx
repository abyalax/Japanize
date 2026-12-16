import { DEFAULT_SETTINGS, DIRECTION_LABEL, MODE_LABEL } from '@japanize/shared';
import { Box, Text } from 'ink';
import type React from 'react';

export interface StatusBarProps {
  cardCount: number;
  lessonCount: number;
  dataDir: string | null;
}

/**
 * Toolbar status, analog Repl.toolbar() di kosakata/shell/repl.py.
 * Direction/mode masih memakai DEFAULT_SETTINGS karena /set belum ada.
 */
export function StatusBar({ cardCount, lessonCount, dataDir }: StatusBarProps): React.JSX.Element {
  return (
    <Box borderStyle="single" paddingX={1} justifyContent="space-between">
      <Text>
        <Text color="cyan">{DIRECTION_LABEL[DEFAULT_SETTINGS.direction]}</Text>
        {'  \u2502  '}
        {lessonCount} pelajaran{'  \u2502  '}
        {cardCount} kata{'  \u2502  '}
        <Text color="cyan">{MODE_LABEL[DEFAULT_SETTINGS.mode]}</Text>
      </Text>
      <Text dimColor>{dataDir ?? '(folder data belum diatur)'}</Text>
    </Box>
  );
}
