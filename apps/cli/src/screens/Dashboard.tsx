import type { Deck, Problem } from '@japanize/shared';
import { Box, Text } from 'ink';
import type React from 'react';

export interface DashboardProps {
  deck: Deck | null;
  deckError: string | null;
  log: string[];
  cardCount: number;
  lessonCount: number;
}

function ProblemLine({ problem }: { problem: Problem }): React.JSX.Element {
  return (
    <Text color="yellow">
      {'\u26A0 '}
      {problem.message}
    </Text>
  );
}

export function Dashboard({ deck, deckError, log, cardCount, lessonCount }: DashboardProps): React.JSX.Element {
  return (
    <Box flexDirection="column" paddingX={1}>
      <Text bold color="magenta">
        {'japanize \u8a9e \u2014 P1: Learning Engine'}
      </Text>
      <Box marginTop={1} flexDirection="column">
        {deckError ? (
          <Text color="red">{deckError}</Text>
        ) : deck ? (
          <Text>
            Deck termuat dari <Text color="green">{deck.root}</Text>
          </Text>
        ) : cardCount > 0 ? (
          <Text>
            {lessonCount} pelajaran, {cardCount} kata (dari database)
          </Text>
        ) : (
          <Text dimColor>
            Belum ada folder data. Set env <Text color="cyan">JAPANIZE_DATA</Text> ke folder berisi "kosakata.csv".
          </Text>
        )}
        {deck?.problems.map((p) => (
          <ProblemLine key={p.message} problem={p} />
        ))}
      </Box>
      <Box marginTop={1} flexDirection="column">
        <Text dimColor>Tekan "/" untuk command palette, "?" untuk /help, Ctrl+C dua kali untuk keluar.</Text>
        <Text dimColor>
          Coba <Text color="cyan">/quiz</Text>, <Text color="cyan">/words</Text>, <Text color="cyan">/stats</Text>.
        </Text>
      </Box>
      {log.length > 0 && (
        <Box marginTop={1} flexDirection="column" borderStyle="single" paddingX={1}>
          {log.slice(-8).map((line) => (
            <Text key={line}>{line}</Text>
          ))}
        </Box>
      )}
    </Box>
  );
}
