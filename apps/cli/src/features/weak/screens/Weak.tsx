/** Tampilan kata lemah saja (tanpa statistik lain). */

import type { ProgressState } from '@japanize/hooks';
import { fill, type Locale, SCREEN_TEXT } from '@japanize/i18n';
import type { Card } from '@japanize/shared';
import { Box, Text } from 'ink';
import type React from 'react';
import { padTerminal, terminalWidth } from '../../../shared/lib/terminalText';
import { PALETTE } from '../../../shared/lib/theme';

export interface WeakProps {
  progress: ProgressState;
  cards: readonly Card[];
  limit: number;
  locale: Locale;
}

/**
 * Weak words screen with design system colors.
 * Based on docs/ui/cli-ui-design-systems.md
 */
export function Weak({ progress, cards, limit, locale }: WeakProps): React.JSX.Element {
  const text = SCREEN_TEXT[locale];
  const weak = progress.weakCards(cards, limit);
  const japaneseWidth = Math.max(8, ...weak.map((w) => terminalWidth(w.card.ja)));
  const indonesianWidth = Math.max(20, ...weak.map((w) => terminalWidth(w.card.idn)));

  if (weak.length === 0) {
    return (
      <Box paddingX={1}>
        <Text dimColor>{text.weakEmpty}</Text>
      </Box>
    );
  }

  return (
    <Box flexDirection="column" paddingX={1}>
      <Text bold color={PALETTE.accent}>
        {fill(text.weakTitle, { n: limit })}
      </Text>
      <Box marginTop={1}>
        <Text dimColor>{text.weakColumns}</Text>
        <Text dimColor>{` ${'\u2500'.repeat(70)}`}</Text>
      </Box>
      {weak.map((w) => (
        <Text key={`${w.card.lesson}-${w.card.index}`}>
          {'  '}
          <Text color={PALETTE.muted}>{w.card.lesson}</Text>
          <Text dimColor>{'  '}</Text>
          <Text color={PALETTE.japanese}>{padTerminal(w.card.ja, japaneseWidth)}</Text>
          <Text dimColor>{'  '}</Text>
          <Text color={PALETTE.indonesian}>{padTerminal(w.card.idn, indonesianWidth)}</Text>
          <Text color={PALETTE.err}>{`  ${w.wrong}       ${w.seen - w.wrong}`}</Text>
        </Text>
      ))}
      <Box marginTop={1}>
        <Text dimColor>{text.weakHint}</Text>
      </Box>
    </Box>
  );
}
