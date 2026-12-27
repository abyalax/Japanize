import { Box, Text } from 'ink';
import type React from 'react';
import { PALETTE } from '../../../shared/lib/theme';

interface WordsEmptyProps {
  lesson: number;
}

export function WordsEmpty({ lesson }: WordsEmptyProps): React.JSX.Element {
  return (
    <Box paddingX={1}>
      <Text color={PALETTE.warn}>Pelajaran {lesson} tidak ada atau kosong. Ketik /words untuk daftar pelajaran.</Text>
    </Box>
  );
}
