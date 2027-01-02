import { meaningOf } from '@japanize/core';
import { type DB, getCardRecords } from '@japanize/database';
import type { Locale } from '@japanize/shared';
import { Box, Text, useInput } from 'ink';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { AnchoredPrompt } from '../../../components/ui/AnchoredPrompt';
import { useTerminalSize } from '../../../hooks';
import { keepVisible, type SearchMode, searchAllCards } from '../../../shared/lib/globalSearch';
import { formatResultRow } from '../../../shared/lib/globalSearchRow';
import { PALETTE } from '../../../shared/lib/theme';
import { useViewport } from '../../../shell/ScrollViewport';

const MODE_LABEL: Record<SearchMode, string> = {
  auto: 'Auto',
  'ja-meaning': 'JP -> arti',
  'meaning-ja': 'arti -> JP',
};

const NEXT_MODE: Record<SearchMode, SearchMode> = {
  auto: 'ja-meaning',
  'ja-meaning': 'meaning-ja',
  'meaning-ja': 'auto',
};

/** Rows of the viewport taken by the search input, hint, and margins around the result list. */
const CHROME_ROWS = 4;
/** Columns taken by the screen padding and the selection marker. */
const CHROME_COLUMNS = 6;
const MIN_PAGE_SIZE = 3;

export interface GlobalSearchProps {
  db: DB;
  version: number;
  /** bahasa arti yang dicari dan ditampilkan (locale aktif) */
  locale: Locale;
  onClose: () => void;
  setInputFocused: (focused: boolean) => void;
}

/** Realtime search over every card. Up/Down move, PageUp/PageDown jump, Tab switches mode, Esc closes. */
export function GlobalSearch({ db, version, locale, onClose, setInputFocused }: GlobalSearchProps): React.JSX.Element {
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
  const results = useMemo(() => searchAllCards(records, query, locale, mode), [records, query, locale, mode]);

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
      <AnchoredPrompt
        prefix={`Cari global (${MODE_LABEL[mode]}): `}
        value={query}
        onChange={(value) => {
          setQuery(value);
          resetPosition();
        }}
        onSubmit={() => {}}
        marginTop={0}
      />
      <Text dimColor>
        Mode {MODE_LABEL[mode]} (Tab ganti) · ↑↓ pindah · Esc tutup · {total} hasil
        {total > 0 ? ` · ${first}-${last} dari ${total}` : ''}
      </Text>
      <Box flexDirection="column" marginTop={1}>
        {visible.map((r, i) => {
          const selected = safeOffset + i === safeCursor;
          return (
            <Text
              key={`${r.card.index}-${r.card.ja}-${r.card.idn}`}
              color={selected ? PALETTE.accent : undefined}
              bold={selected}
            >
              {selected ? '› ' : '  '}
              {formatResultRow(r, rowWidth, meaningOf(r.card, locale).text)}
            </Text>
          );
        })}
      </Box>
    </Box>
  );
}
