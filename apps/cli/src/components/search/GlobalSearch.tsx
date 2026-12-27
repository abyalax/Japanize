import { type DB, getCardRecords } from '@japanize/database';
import { Box, Text, useInput } from 'ink';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { useTerminalSize } from '../../hooks/useTerminalSize.js';
import { keepVisible, type SearchMode, searchAllCards } from '../../lib/globalSearch.js';
import { formatResultRow } from '../../lib/globalSearchRow.js';
import { PALETTE } from '../../lib/theme.js';
import { useViewport } from '../../shell/ScrollViewport.js';
import { TextInput } from '../input/TextInput.js';

const MODE_LABEL: Record<SearchMode, string> = {
  auto: 'Auto',
  'ja-id': 'JP -> ID',
  'id-ja': 'ID -> JP',
};

const NEXT_MODE: Record<SearchMode, SearchMode> = {
  auto: 'ja-id',
  'ja-id': 'id-ja',
  'id-ja': 'auto',
};

/** Rows of the viewport taken by the search input, hint, and margins around the result list. */
const CHROME_ROWS = 4;
/** Columns taken by the screen padding and the selection marker. */
const CHROME_COLUMNS = 6;
const MIN_PAGE_SIZE = 3;

export interface GlobalSearchProps {
  db: DB;
  version: number;
  onClose: () => void;
  setInputFocused: (focused: boolean) => void;
}

/** Realtime search over every card. Up/Down move, PageUp/PageDown jump, Tab switches mode, Esc closes. */
export function GlobalSearch({ db, version, onClose, setInputFocused }: GlobalSearchProps): React.JSX.Element {
  const { columns } = useTerminalSize();
  const { height: viewportHeight } = useViewport();
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<SearchMode>('auto');
  const [cursor, setCursor] = useState(0);
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    setInputFocused(true);
    return () => setInputFocused(false);
  }, [setInputFocused]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: version triggers a re-read after cards change
  const records = useMemo(() => getCardRecords(db), [db, version]);
  const results = useMemo(() => searchAllCards(records, query, mode), [records, query, mode]);

  const pageSize = Math.max(MIN_PAGE_SIZE, viewportHeight - CHROME_ROWS);
  const total = results.length;
  const safeCursor = Math.min(cursor, Math.max(0, total - 1));
  const safeOffset = keepVisible(offset, safeCursor, total, pageSize);
  const visible = results.slice(safeOffset, safeOffset + pageSize);
  const rowWidth = Math.max(10, columns - CHROME_COLUMNS);

  const resetPosition = () => {
    setCursor(0);
    setOffset(0);
  };

  const move = (delta: number) => {
    const next = Math.min(Math.max(safeCursor + delta, 0), Math.max(0, total - 1));
    setCursor(next);
    setOffset(keepVisible(safeOffset, next, total, pageSize));
  };

  useInput((_input, key) => {
    if (key.escape) {
      onClose();
      return;
    }
    if (key.tab) {
      setMode((m) => NEXT_MODE[m]);
      resetPosition();
      return;
    }
    if (key.upArrow) move(-1);
    else if (key.downArrow) move(1);
    else if (key.pageUp) move(-pageSize);
    else if (key.pageDown) move(pageSize);
  });

  const first = total === 0 ? 0 : safeOffset + 1;
  const last = Math.min(safeOffset + pageSize, total);

  return (
    <Box flexDirection="column" paddingX={1}>
      <Box>
        <Text color={PALETTE.accent}>Cari global ({MODE_LABEL[mode]}): </Text>
        <TextInput
          value={query}
          onChange={(value) => {
            setQuery(value);
            resetPosition();
          }}
          onSubmit={() => {}}
        />
      </Box>
      <Text dimColor>
        Mode {MODE_LABEL[mode]} (Tab ganti) · ↑↓ pindah · Esc tutup · {total} hasil
        {total > 0 ? ` · ${first}-${last} dari ${total}` : ''}
      </Text>
      <Box flexDirection="column" marginTop={1}>
        {visible.map((r, i) => {
          const selected = safeOffset + i === safeCursor;
          return (
            <Text
              key={`${
                // biome-ignore lint/suspicious/noArrayIndexKey: <>
                safeOffset + i
              }`}
              color={selected ? PALETTE.accent : undefined}
              bold={selected}
            >
              {selected ? '› ' : '  '}
              {formatResultRow(r, rowWidth)}
            </Text>
          );
        })}
      </Box>
    </Box>
  );
}
