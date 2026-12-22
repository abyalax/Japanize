import type { GrammarPattern } from '@japanize/shared';
import { Box, Text } from 'ink';
import type React from 'react';
import { PALETTE } from '../lib/theme.js';

export interface PatternsProps {
  patterns: GrammarPattern[];
  /** bila diisi, tampilkan detail satu pola */
  patternId?: string;
}

/**
 * Patterns screen with design system colors.
 * Based on docs/ui/cli-ui-design-systems.md
 */
function Detail({ pattern }: { pattern: GrammarPattern }): React.JSX.Element {
  return (
    <Box flexDirection="column">
      <Text bold color={PALETTE.accent}>
        {pattern.title} <Text dimColor>({pattern.level})</Text>
      </Text>
      <Text>
        Rumus: <Text color={PALETTE.accent}>{pattern.formula}</Text>
      </Text>
      <Box marginTop={1}>
        <Text>{pattern.explanation}</Text>
      </Box>
      <Box marginTop={1} flexDirection="column">
        <Text bold color={PALETTE.accent}>
          Contoh
        </Text>
        {pattern.examples.map((e) => (
          <Box key={e.id} flexDirection="column" marginTop={1}>
            <Text color={PALETTE.japanese}>{e.ja}</Text>
            <Text color={PALETTE.indonesian}>{e.idn}</Text>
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
  // Keep the list within a typical terminal viewport. The full catalog remains available through
  // `/patterns <id>` and the command palette, while the heading stays visible on small screens.
  const visiblePatterns = patterns.slice(0, 16);
  return (
    <Box flexDirection="column" paddingX={1}>
      {selected ? (
        <Detail pattern={selected} />
      ) : (
        <>
          <Text bold color={PALETTE.accent}>
            Pola grammar ({patterns.length})
          </Text>
          {visiblePatterns.map((p) => (
            <Text key={p.id}>
              <Text color={PALETTE.accent}>{p.id}</Text> — {p.title}
              <Text dimColor> {p.formula}</Text>
            </Text>
          ))}
          {patterns.length > visiblePatterns.length && (
            <Text dimColor>
              Menampilkan {visiblePatterns.length} dari {patterns.length}; cari ID lewat /patterns {'<id>'}.
            </Text>
          )}
          <Box marginTop={1} flexDirection="column">
            <Text dimColor>Detail: /patterns {'<id>'} Latihan: /build, /translate id-ja, /translate ja-id</Text>
            <Text dimColor>Esc untuk kembali ke dashboard.</Text>
          </Box>
        </>
      )}
    </Box>
  );
}
