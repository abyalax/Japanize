import { Box, Text } from 'ink';
import type React from 'react';
import { useEffect } from 'react';
import { AnchoredPrompt } from '../../../components/ui/AnchoredPrompt';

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
      <AnchoredPrompt
        prefix="Cari: "
        value={query}
        onChange={onQueryChange}
        onSubmit={onClose}
        marginTop={0}
        suffix={<Text dimColor> (Fuse · Enter selesai · Esc hapus/tutup)</Text>}
      />
    </Box>
  );
}
