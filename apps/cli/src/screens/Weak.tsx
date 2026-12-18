/** Tampilan kata lemah saja (tanpa statistik lain). */

import type { ProgressState } from '@japanize/hooks';
import type { Card } from '@japanize/shared';
import { Box, Text } from 'ink';
import type React from 'react';
import { inkColors } from '../lib/theme.js';

export interface WeakProps {
  progress: ProgressState;
  cards: readonly Card[];
  limit: number;
}

/**
 * Weak words screen with design system colors.
 * Based on docs/ui/cli-ui-design-systems.md
 */
export function Weak({ progress, cards, limit }: WeakProps): React.JSX.Element {
  const weak = progress.weakCards(cards, limit);

  if (weak.length === 0) {
    return (
      <Box paddingX={1}>
        <Text dimColor>Belum ada kata yang salah. Bagus!</Text>
      </Box>
    );
  }

  return (
    <Box flexDirection="column" paddingX={1}>
      <Text bold color={inkColors.cyan}>
        Kata lemah (top {limit})
      </Text>
      <Box marginTop={1}>
        <Text dimColor>{'  P   Jepang           Indonesia                  Salah   Benar'}</Text>
        <Text dimColor>{` ${'\u2500'.repeat(70)}`}</Text>
      </Box>
      {weak.map((w) => (
        <Text key={`${w.card.lesson}-${w.card.index}`}>
          {'  '}
          <Text color={inkColors.muted}>{w.card.lesson}</Text>
          <Text dimColor>{'  '}</Text>
          <Text color={inkColors.lavender}>{w.card.ja}</Text>
          <Text dimColor>{'  '}</Text>
          <Text color={inkColors.cyan}>{w.card.idn}</Text>
          <Text color={inkColors.err}>{`  ${w.wrong}       ${w.seen - w.wrong}`}</Text>
        </Text>
      ))}
      <Box marginTop={1}>
        <Text dimColor>/quiz --weak melatih kata-kata ini.</Text>
      </Box>
    </Box>
  );
}
