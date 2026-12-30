import { Box, Text } from 'ink';
import type React from 'react';
import { PALETTE } from '../../../shared/lib/theme';

interface WordsEmptyProps {
  lesson: number;
}

export function WordsEmpty({ lesson }: WordsEmptyProps): React.JSX.Element {
  return (
    <Box paddingX={1}>
      <Text color={PALETTE.warn}>
        {lesson === -1
          ? 'Belum ada kata. Set JAPANIZE_DATA atau tambah dengan /add.'
          : `Pelajaran ${lesson} tidak ada atau kosong. Ketik /words untuk melihat semua kata.`}
      </Text>
    </Box>
  );
}
