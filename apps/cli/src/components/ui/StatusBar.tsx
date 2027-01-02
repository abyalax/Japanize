import { DIRECTION_LABEL, MODE_LABEL, type Settings } from '@japanize/shared';
import { Box, Text } from 'ink';
import type React from 'react';
import { PALETTE } from '../../shared/lib/theme.js';
import { useCliText } from '../../shell/useCliText.js';

export interface StatusBarProps {
  cardCount: number;
  lessonCount: number;
  dataDir: string | null;
  settings?: Settings;
  width: number;
  sidebarVisible: boolean;
  status: 'ready' | 'quiz active';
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
  width,
  sidebarVisible,
  status,
}: StatusBarProps): React.JSX.Element {
  const text = useCliText();
  const direction = settings?.direction ?? 'meaning-ja';
  const mode = settings?.mode ?? 'type';
  const lessons = settings?.lessons ?? 'all';

  return (
    <Box width={width} borderStyle="round" borderColor={PALETTE.muted} paddingX={1} justifyContent="space-between">
      <Text wrap="truncate-end">
        <Text color={PALETTE.accent}>{DIRECTION_LABEL[direction]}</Text>
        {' \u2502 '}
        <Text>
          {text.lessonsLabel} {lessons === 'all' ? text.allWord : lessons}
        </Text>
        {' \u2502 '}
        <Text color={PALETTE.accent}>{MODE_LABEL[mode]}</Text>
        {' \u2502 '}
        <Text>{cardCount} kata</Text>
        {' \u2502 '}
        <Text color={PALETTE.warn}>/ {text.commands}</Text>
        {width >= 90 && (
          <>
            {' │ '}
            <Text color={PALETTE.muted}>{sidebarVisible ? 'Ctrl+↑ hide' : 'Ctrl+↑ show'}</Text>
          </>
        )}
      </Text>
      <Box flexShrink={0} marginLeft={1}>
        <Text color={status === 'ready' ? PALETTE.ok : PALETTE.warn}>{status}</Text>
      </Box>
    </Box>
  );
}
