/**
 * Header component showing application identity and current working context
 * Based on docs/ui/cli-ui-design-systems.md section 5.1
 */

import { DIRECTION_LABEL, MODE_LABEL, type Settings } from '@japanize/shared';
import { Box, Text } from 'ink';
import type React from 'react';
import { typography } from '../lib/theme.js';

export interface HeaderProps {
  dataDir: string | null;
  cardCount: number;
  lessonCount: number;
  settings?: Settings;
}

/**
 * Header panel presents application identity and the current working context.
 * Information order:
 * 1. Application name and version
 * 2. Data directory and dataset summary
 * 3. Active language direction, selected lesson and quiz mode
 * 4. Frequently used commands
 */
export function Header({ dataDir, cardCount, lessonCount, settings }: HeaderProps): React.JSX.Element {
  const direction = settings?.direction ?? 'id-ja';
  const mode = settings?.mode ?? 'type';
  const lessons = settings?.lessons ?? 'all';

  return (
    <Box flexDirection="column" borderStyle="round" borderColor="blue" paddingX={1}>
      {/* Application name and version */}
      <Box justifyContent="center">
        <Text bold color="blue">
          {'\u65e5\u672c\u5316  japanize   v0.1.0'}
        </Text>
      </Box>

      {/* Data directory and dataset summary */}
      <Box>
        <Text color="gray">Data  </Text>
        <Text>{dataDir ?? '(folder data belum diatur)'}</Text>
        <Text color="gray">  ·  </Text>
        <Text>
          {lessonCount} pelajaran, {cardCount} kata
        </Text>
      </Box>

      {/* Active language direction, selected lesson and quiz mode */}
      <Box>
        <Text color="gray">Aktif  </Text>
        <Text color="cyan">{DIRECTION_LABEL[direction]}</Text>
        <Text color="gray">  ·  </Text>
        <Text>{lessons === 'all' ? 'semua' : lessons}</Text>
        <Text color="gray">  ·  </Text>
        <Text color="cyan">{MODE_LABEL[mode]}</Text>
      </Box>

      {/* Frequently used commands */}
      <Box justifyContent="center">
        <Text color="yellow">
          /quiz mulai  /switch balik arah  /lessons pilih pelajaran  /help bantuan
        </Text>
      </Box>
    </Box>
  );
}
