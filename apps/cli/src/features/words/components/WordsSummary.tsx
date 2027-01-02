import { Box, Text } from 'ink';
import type React from 'react';
import { PALETTE } from '../../../shared/lib/theme.js';
import { useCliText } from '../../../shell/useCliText.js';
import type { WordsData } from './index.js';

interface WordsSummaryProps {
  summaries: WordsData['summaries'];
}

export function WordsSummary({ summaries }: WordsSummaryProps): React.JSX.Element {
  const text = useCliText();
  const total = summaries.reduce((n, s) => n + s.cardCount, 0);
  return (
    <Box flexDirection="column" paddingX={1}>
      <Text bold color={PALETTE.accent}>
        Daftar kata
      </Text>
      <Text dimColor>
        ({summaries.length} pelajaran, {total} kata)
      </Text>
      {summaries.length === 0 && <Text dimColor>{text.noWords}</Text>}
      {summaries.map((s) => (
        <Text key={s.number}>
          {'  '}
          <Text color={PALETTE.muted}>P{String(s.number).padStart(2)}</Text>
          <Text dimColor>{'  '}</Text>
          <Text>{s.cardCount} kata</Text>
          {s.userCount > 0 && <Text color={PALETTE.warn}>{`  (+${s.userCount} buatan sendiri)`}</Text>}
        </Text>
      ))}
      <Box marginTop={1}>
        <Text dimColor>
          /words all melihat semua kata · /words N melihat isi pelajaran · /add N jepang | indonesia menambah kata · Esc kembali.
        </Text>
      </Box>
    </Box>
  );
}
