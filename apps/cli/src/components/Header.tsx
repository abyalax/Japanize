/**
 * Header component showing application identity and current working context
 * Layout matches the japanize CLI design: logo slot on the left (~1/4 width)
 * and vertical status labels on the right inside a single rounded box.
 */

import { DIRECTION_LABEL, MODE_LABEL, type Settings } from '@japanize/shared';
import { Box, Text } from 'ink';
import Gradient from 'ink-gradient';
import type React from 'react';
import { PALETTE } from '../lib/theme.js';

export interface HeaderProps {
  dataDir: string | null;
  cardCount: number;
  lessonCount: number;
  settings?: Settings;
}

export function Header({ dataDir, cardCount, lessonCount, settings }: HeaderProps): React.JSX.Element {
  const direction = settings?.direction ?? 'id-ja';
  const mode = settings?.mode ?? 'type';
  const lessons = settings?.lessons ?? 'all';
  const resolvedDataDir = dataDir || settings?.dataDir;

  return (
    <Box flexDirection="row" borderStyle="round" borderColor={PALETTE.accent} paddingX={2} paddingY={0} alignItems="center">
      {/* Vertical divider between logo and status labels */}
      <Box
        borderStyle="single"
        borderTop={false}
        borderBottom={false}
        borderRight={false}
        borderLeft={false}
        paddingLeft={2}
        flexGrow={1}
        flexDirection="column"
      >
        <Box justifyContent="space-between">
          <Box gap={1}>
            <Gradient colors={[PALETTE.gradientStart, PALETTE.white, PALETTE.gradientEnd]}>
              <Text color="white">和習</Text>
            </Gradient>
            <Text color={PALETTE.accent}>japanize</Text>
          </Box>
          <Text color={PALETTE.muted}>v0.1.0</Text>
        </Box>

        <Box>
          <Box width={11}>
            <Text color={PALETTE.muted}>Mode</Text>
          </Box>
          <Text color={PALETTE.muted}>: </Text>
          <Text color={PALETTE.accent}>Hiragana</Text>
          <Text color={PALETTE.muted}>{' & '}</Text>
          <Text color={PALETTE.accent}>Katakana</Text>
        </Box>

        <Box>
          <Box width={11}>
            <Text color={PALETTE.muted}>Dataset</Text>
          </Box>
          <Text color={PALETTE.muted}>: </Text>
          <Text color={PALETTE.accent}>{lessons === 'all' ? 'Semua' : lessons}</Text>
          <Text color={PALETTE.muted}>
            {' '}
            ({lessonCount} pelajaran, {cardCount} kata · {resolvedDataDir})
          </Text>
        </Box>

        <Box>
          <Box width={11}>
            <Text color={PALETTE.muted}>Difficulty</Text>
          </Box>
          <Text color={PALETTE.muted}>: </Text>
          <Text color={PALETTE.accent}>JLPT N5</Text>
        </Box>

        <Box>
          <Box width={11}>
            <Text color={PALETTE.muted}>Input Type</Text>
          </Box>
          <Text color={PALETTE.muted}>: </Text>
          <Text color={PALETTE.accent}>{MODE_LABEL[mode]}</Text>
          <Text color={PALETTE.muted}> · {DIRECTION_LABEL[direction]}</Text>
        </Box>
      </Box>
    </Box>
  );
}
