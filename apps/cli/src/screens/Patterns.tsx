import type { GrammarPattern } from '@japanize/shared';
import { Box, Text } from 'ink';
import type React from 'react';

export interface PatternsProps {
  patterns: GrammarPattern[];
  /** bila diisi, tampilkan detail satu pola */
  patternId?: string;
}

function Detail({ pattern }: { pattern: GrammarPattern }): React.JSX.Element {
  return (
    <Box flexDirection="column">
      <Text bold color="magenta">
        {pattern.title} <Text dimColor>({pattern.level})</Text>
      </Text>
      <Text>
        Rumus: <Text color="cyan">{pattern.formula}</Text>
      </Text>
      <Box marginTop={1}>
        <Text>{pattern.explanation}</Text>
      </Box>
      <Box marginTop={1} flexDirection="column">
        <Text bold>Contoh</Text>
        {pattern.examples.map((e) => (
          <Box key={e.id} flexDirection="column" marginTop={1}>
            <Text>{e.ja}</Text>
            <Text dimColor>{e.idn}</Text>
          </Box>
        ))}
      </Box>
      <Box marginTop={1} flexDirection="column">
        <Text dimColor>
          Latihan: /build {pattern.id} /translate id-ja {pattern.id} /translate ja-id {pattern.id}
        </Text>
        <Text dimColor>Esc untuk kembali ke dashboard.</Text>
      </Box>
    </Box>
  );
}

export function Patterns({ patterns, patternId }: PatternsProps): React.JSX.Element {
  const selected = patternId ? patterns.find((p) => p.id === patternId) : undefined;
  return (
    <Box flexDirection="column" paddingX={1}>
      {selected ? (
        <Detail pattern={selected} />
      ) : (
        <>
          <Text bold>Pola grammar ({patterns.length})</Text>
          {patterns.map((p) => (
            <Text key={p.id}>
              <Text color="cyan">{p.id}</Text> {'\u2014'} {p.title}
              <Text dimColor> {p.formula}</Text>
            </Text>
          ))}
          <Box marginTop={1} flexDirection="column">
            <Text dimColor>Detail: /patterns {'<id>'} Latihan: /build, /translate id-ja, /translate ja-id</Text>
            <Text dimColor>Esc untuk kembali ke dashboard.</Text>
          </Box>
        </>
      )}
    </Box>
  );
}
