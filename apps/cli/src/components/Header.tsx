/**
 * Header component showing application identity and current working context
 * Layout matches the japanize CLI design: logo slot on the left (~1/4 width)
 * and vertical status labels on the right inside a single rounded box.
 */

import { DIRECTION_LABEL, MODE_LABEL, type Settings } from '@japanize/shared';
import { Box, Text } from 'ink';
import type React from 'react';
import BigText from 'ink-big-text';
import Gradient from 'ink-gradient';
import { inkColors } from '../lib/theme.js';

export interface HeaderProps {
  dataDir: string | null;
  cardCount: number;
  lessonCount: number;
  settings?: Settings;
  streak?: number;
  progressCurrent?: number;
  progressTotal?: number;
}

/**
 * Renders a compact text-based progress bar for Ink terminals.
 */
function renderProgressBar(current: number, total: number, width = 18): string {
  if (total <= 0) return `[${'░'.repeat(width)}] (0%)`;
  const ratio = Math.min(1, Math.max(0, current / total));
  const filled = Math.round(ratio * width);
  const empty = width - filled;
  const percent = Math.round(ratio * 100);
  return `[${'█'.repeat(filled)}${'░'.repeat(empty)}] (${percent}%)`;
}

export function Header({
  dataDir,
  cardCount,
  lessonCount,
  settings,
  streak = 0,
  progressCurrent = 0,
  progressTotal = cardCount,
}: HeaderProps): React.JSX.Element {
  const direction = settings?.direction ?? 'id-ja';
  const mode = settings?.mode ?? 'type';
  const lessons = settings?.lessons ?? 'all';
  const resolvedDataDir = dataDir || settings?.dataDir || 'data/';
  const progressBar = renderProgressBar(progressCurrent, progressTotal);

  return (
    <Box flexDirection="row" borderStyle="round" borderColor={inkColors.muted} paddingX={2} paddingY={0} alignItems="center">
      {/* Left slot: japanize logo (~1/4 width) */}
      <Box flexDirection="column" alignItems="center" justifyContent="center" paddingRight={2}>
        <Gradient colors={['#2e5bff', '#ffffff', '#2ef1ff']}>
          <Text color="white">和習</Text>
        </Gradient>
        <Box gap={1}>
          <Text color={inkColors.muted}>japanize</Text>
        </Box>
      </Box>

      {/* Vertical divider between logo and status labels */}
      <Box
        borderStyle="single"
        borderTop={false}
        borderBottom={false}
        borderRight={false}
        borderColor={inkColors.muted}
        paddingLeft={2}
        flexGrow={1}
        flexDirection="column"
      >
        <Box>
          <Box width={11}>
            <Text color={inkColors.muted}>Mode</Text>
          </Box>
          <Text color={inkColors.muted}>: </Text>
          <Text color={inkColors.cyan}>{MODE_LABEL[mode]}</Text>
          <Text color={inkColors.muted}> · {DIRECTION_LABEL[direction]}</Text>
        </Box>

        <Box>
          <Box width={11}>
            <Text color={inkColors.muted}>Streak</Text>
          </Box>
          <Text color={inkColors.muted}>: </Text>
          <Text color={inkColors.warn} bold>
            {streak} 🔥
          </Text>
        </Box>

        <Box>
          <Box width={11}>
            <Text color={inkColors.muted}>Progress</Text>
          </Box>
          <Text color={inkColors.muted}>: </Text>
          <Text>
            {progressCurrent} / {progressTotal}{' '}
          </Text>
          <Text color={inkColors.ok}>{progressBar}</Text>
        </Box>

        <Box>
          <Box width={11}>
            <Text color={inkColors.muted}>Dataset</Text>
          </Box>
          <Text color={inkColors.muted}>: </Text>
          <Text>{lessons === 'all' ? 'semua' : lessons}</Text>
          <Text color={inkColors.muted}>
            {' '}
            ({lessonCount} pelajaran, {cardCount} kata · {resolvedDataDir})
          </Text>
        </Box>
      </Box>
    </Box>
  );
}
