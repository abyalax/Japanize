import React from "react";
import { Box, Text } from "ink";
import type { Deck, Problem } from "@japanize/shared";

export interface DashboardProps {
  deck: Deck | null;
  deckError: string | null;
  log: string[];
}

function ProblemLine({ problem }: { problem: Problem }): React.JSX.Element {
  return (
    <Text color="yellow">
      {"\u26A0 "}
      {problem.message}
    </Text>
  );
}

export function Dashboard({ deck, deckError, log }: DashboardProps): React.JSX.Element {
  return (
    <Box flexDirection="column" paddingX={1}>
      <Text bold color="magenta">
        {"japanize \u8a9e \u2014 P1: Learning Engine"}
      </Text>
      <Box marginTop={1} flexDirection="column">
        {deckError ? (
          <Text color="red">{deckError}</Text>
        ) : deck ? (
          <Text>
            Deck termuat dari <Text color="green">{deck.root}</Text>
          </Text>
        ) : (
          <Text dimColor>
            Belum ada folder data. Set env <Text color="cyan">JAPANIZE_DATA</Text> ke folder berisi
            "Kosakata - Japanese.md" dan "Kosakata - Indonesian.md".
          </Text>
        )}
        {deck?.problems.map((p, i) => <ProblemLine key={i} problem={p} />)}
      </Box>
      <Box marginTop={1} flexDirection="column">
        <Text dimColor>Tekan "/" untuk command palette, "?" untuk /help, Ctrl+C dua kali untuk keluar.</Text>
        <Text dimColor>
          Coba <Text color="cyan">/quiz</Text>, <Text color="cyan">/words</Text>, <Text color="cyan">/stats</Text>.
        </Text>
      </Box>
      {log.length > 0 && (
        <Box marginTop={1} flexDirection="column" borderStyle="single" paddingX={1}>
          {log.slice(-8).map((line, i) => (
            <Text key={i}>{line}</Text>
          ))}
        </Box>
      )}
    </Box>
  );
}
