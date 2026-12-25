import { type DB, getCardRecords } from '@japanize/database';
import { Box, Text, useInput } from 'ink';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { type SearchDirection, searchAllCards } from '../../lib/globalSearch.js';
import { PALETTE } from '../../lib/theme.js';
import { TextInput } from '../input/TextInput.js';

const DIRECTION_LABEL: Record<SearchDirection, string> = {
  'ja-id': 'JP -> ID',
  'id-ja': 'ID -> JP',
};

export interface GlobalSearchProps {
  db: DB;
  version: number;
  onClose: () => void;
  setInputFocused: (focused: boolean) => void;
}

/** Realtime search over every card in every lesson. Tab switches direction, Esc closes. */
export function GlobalSearch({ db, version, onClose, setInputFocused }: GlobalSearchProps): React.JSX.Element {
  const [query, setQuery] = useState('');
  const [direction, setDirection] = useState<SearchDirection>('ja-id');

  useEffect(() => {
    setInputFocused(true);
    return () => setInputFocused(false);
  }, [setInputFocused]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: version triggers a re-read after cards change
  const records = useMemo(() => getCardRecords(db), [db, version]);
  const results = useMemo(() => searchAllCards(records, query, direction), [records, query, direction]);

  useInput((_input, key) => {
    if (key.escape) {
      onClose();
      return;
    }
    if (key.tab) setDirection((d) => (d === 'ja-id' ? 'id-ja' : 'ja-id'));
  });

  return (
    <Box flexDirection="column" paddingX={1}>
      <Box>
        <Text color={PALETTE.accent}>Cari global ({DIRECTION_LABEL[direction]}): </Text>
        <TextInput value={query} onChange={setQuery} onSubmit={() => {}} />
      </Box>
      <Text dimColor>
        Arah {DIRECTION_LABEL[direction]} (Tab ganti) · Esc tutup · {results.length} hasil
      </Text>
      <Box flexDirection="column" marginTop={1}>
        {results.map((r, i) => (
          <Text
            key={`${r.card.ja}-${r.card.idn}-${
              // biome-ignore lint/suspicious/noArrayIndexKey: <>
              i
            }`}
          >
            {r.card.ja} {r.card.idn}
          </Text>
        ))}
      </Box>
    </Box>
  );
}
