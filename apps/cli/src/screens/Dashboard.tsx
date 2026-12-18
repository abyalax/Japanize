import type { Deck, Problem } from '@japanize/shared';
import { Box, Text } from 'ink';
import type React from 'react';
import { inkColors } from '../lib/theme.js';

export interface DashboardProps {
  deck: Deck | null;
  deckError: string | null;
  log: string[];
  cardCount: number;
  lessonCount: number;
  /** kata yang jatuh tempo menurut SRS (P3.5.2) */
  dueCount?: number;
}

function ProblemLine({ problem }: { problem: Problem }): React.JSX.Element {
  return (
    <Text color={inkColors.warn}>
      {'\u26A0 '}
      {problem.message}
    </Text>
  );
}

/**
 * Dashboard screen with design system colors.
 * Based on docs/ui/cli-ui-design-systems.md
 */
export function Dashboard({ deck, deckError, log, cardCount, lessonCount, dueCount = 0 }: DashboardProps): React.JSX.Element {
  return (
    <Box flexDirection="column" paddingX={1}>
      {deckError ? (
        <Text color={inkColors.err}>{deckError}</Text>
      ) : deck ? (
        <Text>
          Deck termuat dari <Text color={inkColors.ok}>{deck.root}</Text>
        </Text>
      ) : cardCount > 0 ? (
        <Text>
          {lessonCount} pelajaran, {cardCount} kata (dari database)
        </Text>
      ) : (
        <Text dimColor>
          Belum ada folder data. Set env <Text color={inkColors.cyan}>JAPANIZE_DATA</Text> ke folder berisi "kosakata.csv".
        </Text>
      )}
      {deck?.problems.map((p) => (
        <ProblemLine key={p.message} problem={p} />
      ))}
      {dueCount > 0 && (
        <Text color={inkColors.lavender}>
          {dueCount} kata jatuh tempo hari ini — ketik <Text color={inkColors.warn}>/due</Text> untuk mengulangnya.
        </Text>
      )}
      <Box marginTop={1} flexDirection="column">
        <Text dimColor>Tekan "/" untuk command palette, "?" untuk /help, Ctrl+C dua kali untuk keluar.</Text>
        <Text dimColor>
          Coba <Text color={inkColors.warn}>/quiz</Text>, <Text color={inkColors.warn}>/words</Text>, <Text color={inkColors.warn}>/stats</Text>.
        </Text>
      </Box>
      {log.length > 0 && (
        <Box marginTop={1} flexDirection="column" borderStyle="round" borderColor={inkColors.cyan} paddingX={1}>
          {log.slice(-8).map((line) => (
            <Text key={line}>{line}</Text>
          ))}
        </Box>
      )}
    </Box>
  );
}
