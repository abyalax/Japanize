import { Box, Text } from 'ink';
import type React from 'react';
import { useEffect } from 'react';
import { PALETTE } from '../../lib/theme.js';
import { TextInput } from '../input/TextInput.js';

interface WordsSearchProps {
  query: string;
  onQueryChange: (value: string) => void;
  onClose: () => void;
  setInputFocused: (focused: boolean) => void;
}

export function WordsSearch({ query, onQueryChange, onClose, setInputFocused }: WordsSearchProps): React.JSX.Element {
  useEffect(() => {
    setInputFocused(true);
    return () => setInputFocused(false);
  }, [setInputFocused]);

  return (
    <Box paddingX={1}>
      <Text color={PALETTE.accent}>Cari: </Text>
      <TextInput value={query} onChange={onQueryChange} onSubmit={onClose} />
      <Text dimColor> (Fuse · Enter selesai · Esc hapus/tutup)</Text>
    </Box>
  );
}
