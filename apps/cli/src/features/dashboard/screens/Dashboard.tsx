import { fill } from '@japanize/i18n';
import type { DashboardView } from '@japanize/onboarding';
import type { Deck, Problem } from '@japanize/shared';
import { Box, Text } from 'ink';
import type React from 'react';
import { PALETTE } from '../../../shared/lib/theme';
import { useCliText } from '../../../shell/useCliText.js';
import { NextStepCard } from '../../grammar/components/NextStepCard';

export interface DashboardProps {
  deck: Deck | null;
  deckError: string | null;
  log: string[];
  cardCount: number;
  lessonCount: number;
  /** kata yang jatuh tempo menurut SRS (P3.5.2) */
  dueCount?: number;
  /** kartu "Langkah berikutnya" dari engine onboarding (P6.4.2) */
  learn?: DashboardView;
  /** strip "Today · Streak · Due" dari @japanize/dashboard (P7.6.2) */
  summary?: { today: string; streak: string; due: string };
}

function ProblemLine({ problem }: { problem: Problem }): React.JSX.Element {
  return (
    <Text color={PALETTE.warn}>
      {'\u26A0 '}
      {problem.message}
    </Text>
  );
}

/**
 * Dashboard screen with design system colors.
 * Based on docs/ui/cli-ui-design-systems.md
 */
export function Dashboard({
  deck,
  deckError,
  log,
  cardCount,
  lessonCount,
  dueCount = 0,
  learn,
  summary,
}: DashboardProps): React.JSX.Element {
  const text = useCliText();
  return (
    <Box flexDirection="column" paddingX={1}>
      {deckError ? (
        <Text color={PALETTE.err}>{deckError}</Text>
      ) : deck ? (
        <Text>
          Deck termuat dari <Text color={PALETTE.ok}>{deck.root}</Text>
        </Text>
      ) : cardCount > 0 ? (
        <Text>{fill(text.dashLessonsCards, { lessons: lessonCount, cards: cardCount })}</Text>
      ) : (
        <Text dimColor>
          {text.dashNoDataPre} <Text color={PALETTE.accent}>JAPANIZE_DATA</Text> {text.dashNoDataPost}
        </Text>
      )}
      {deck?.problems.map((p) => (
        <ProblemLine key={p.message} problem={p} />
      ))}
      {dueCount > 0 && (
        <Text color={PALETTE.surface}>
          {fill(text.dashDuePre, { n: dueCount })} <Text color={PALETTE.warn}>/due</Text> {text.dashDuePost}
        </Text>
      )}
      {learn && <NextStepCard view={learn} />}
      {summary && (
        <Box marginTop={1} flexWrap="wrap" columnGap={4}>
          <Text>
            {text.today} {summary.today}
          </Text>
          <Text>
            {text.streak} {summary.streak}
          </Text>
          <Text>
            {text.due} {summary.due} (/due)
          </Text>
          <Text dimColor>{text.stats}</Text>
        </Box>
      )}
      <Box marginTop={1} flexDirection="column">
        <Text dimColor>{text.dashHint}</Text>
        <Text dimColor>
          {text.dashTryPre} <Text color={PALETTE.warn}>/quiz</Text>, <Text color={PALETTE.warn}>/words</Text>,{' '}
          <Text color={PALETTE.warn}>/stats</Text>.
        </Text>
      </Box>
      {log.length > 0 && (
        <Box marginTop={1} flexDirection="column" borderStyle="round" borderColor={PALETTE.accent} paddingX={1}>
          {log.slice(-8).map((line) => (
            <Text key={line}>{line}</Text>
          ))}
        </Box>
      )}
    </Box>
  );
}
