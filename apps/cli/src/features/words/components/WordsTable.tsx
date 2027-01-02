import { Box, Text } from 'ink';
import type React from 'react';
import { ViewTable } from '../../../components/ui/ViewTable.js';
import { terminalWidth, truncateTerminal } from '../../../shared/lib/terminalText.js';
import { PALETTE } from '../../../shared/lib/theme.js';
import { useCliText } from '../../../shell/useCliText.js';
import { type CardRecord, WORDS_PAGE_SIZE, type WordsNavigationCalculated, type WordsNavigationState } from './index.js';
import { WordsSearch } from './WordsSearch.js';

interface WordsTableProps {
  lesson: number;
  query: string;
  searchOpen: boolean;
  records: CardRecord[];
  filteredRecords: CardRecord[];
  navigation: WordsNavigationState & WordsNavigationCalculated;
  contentWidth: number;
  onQueryChange: (value: string) => void;
  onSearchClose: () => void;
  setInputFocused: (focused: boolean) => void;
}

export function WordsTable({
  lesson,
  query,
  searchOpen,
  records,
  filteredRecords,
  navigation,
  contentWidth,
  onQueryChange,
  onSearchClose,
  setInputFocused,
}: WordsTableProps): React.JSX.Element {
  const text = useCliText();
  const { scrollOffset, fullList, pages, current, fullListRows } = navigation;

  const slice = fullList
    ? filteredRecords.slice(scrollOffset, scrollOffset + fullListRows)
    : filteredRecords.slice(current * WORDS_PAGE_SIZE, (current + 1) * WORDS_PAGE_SIZE);
  const tableWidth = Math.max(20, contentWidth - 4);
  const japaneseWidth = Math.min(tableWidth - 22, Math.max(6, ...records.map(({ card }) => terminalWidth(card.ja))));
  const indonesianWidth = Math.max(8, tableWidth - japaneseWidth - 15);

  return (
    <Box flexDirection="column">
      {searchOpen && (
        <WordsSearch query={query} onQueryChange={onQueryChange} onClose={onSearchClose} setInputFocused={setInputFocused} />
      )}
      <ViewTable
        title={`Daftar kata - ${lesson === -1 ? 'Semua kata' : `Pelajaran ${lesson}`}`}
        summary={`(${filteredRecords.length}${query ? `/${records.length}` : ''} kata${fullList ? `, tampilan penuh · ${filteredRecords.length ? scrollOffset + 1 : 0}–${Math.min(scrollOffset + fullListRows, filteredRecords.length)}/${filteredRecords.length}` : `, halaman ${current + 1}/${pages}`})`}
        header={`  P    #   ${truncateTerminal('Jepang', japaneseWidth)}  ${truncateTerminal('Indonesia', indonesianWidth)}`}
        separator={` ${'─'.repeat(tableWidth - 1)}`}
        rows={slice}
        rowKey={({ card }) => `${card.lesson}-${card.index}-${card.ja}`}
        renderRow={({ card, source }) => (
          <Text>
            {'  '}
            <Text color={PALETTE.muted}>{card.lesson}</Text>
            <Text dimColor>{'  '}</Text>
            <Text color={PALETTE.muted}>{String(card.index).padStart(3)}</Text>
            <Text dimColor>{'  '}</Text>
            <Text color={PALETTE.japanese}>{truncateTerminal(card.ja, japaneseWidth)}</Text>
            <Text dimColor>{'  '}</Text>
            <Text color={PALETTE.indonesian}>{truncateTerminal(card.idn, indonesianWidth)}</Text>
            {source === 'user' && <Text color={PALETTE.warn}>{'  *'}</Text>}
          </Text>
        )}
        footer={`${fullList ? 'j/k atau ↑/↓ gulir · ' : pages > 1 ? '←/→ atau p/n pindah halaman · ' : ''}Ctrl+F cari · f ubah tampilan · * = buatan sendiri (bisa /edit, /rm) · Esc kembali.`}
      />
      {filteredRecords.length === 0 && (
        <Box paddingX={1}>
          <Text dimColor>{text.noMatchingWords}</Text>
        </Box>
      )}
    </Box>
  );
}
