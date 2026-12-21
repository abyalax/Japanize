import { Box, Text } from 'ink';
import TextInput from 'ink-text-input';
import type React from 'react';
import { PALETTE } from '../../lib/theme.js';

interface WordsSearchProps {
  query: string;
  onQueryChange: (value: string) => void;
  onClose: () => void;
}

export function WordsSearch({ query, onQueryChange, onClose }: WordsSearchProps): React.JSX.Element {
  return (
    <Box paddingX={1}>
      <Text color={PALETTE.accent}>Cari: </Text>
      <TextInput value={query} onChange={onQueryChange} onSubmit={onClose} />
      <Text dimColor> (Fuse · Enter selesai · Esc hapus/tutup)</Text>
    </Box>
  );
}
