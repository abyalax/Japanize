/** Daftar kata: ringkasan pelajaran, atau isi satu pelajaran dengan paging dan pencarian. */

import { useRef } from 'react';
import { useWordsData } from '../../hooks/words/useWordsData.js';
import { useWordsNavigation } from '../../hooks/words/useWordsNavigation.js';
import { useWordsSearch } from '../../hooks/words/useWordsSearch.js';
import type { WORDS_PAGE_SIZE, WordsProps } from './index.js';
import { WordsEmpty } from './WordsEmpty.js';
import { WordsSummary } from './WordsSummary.js';
import { WordsTable } from './WordsTable.js';

export type { WORDS_PAGE_SIZE };

export function Words({ db, lesson, version, active, contentWidth, setInputFocused }: WordsProps): React.JSX.Element {
  const navigationRef = useRef<ReturnType<typeof useWordsNavigation> | null>(null);

  const { query, searchOpen, setQuery, setSearchOpen } = useWordsSearch(
    active,
    lesson,
    () => {
      navigationRef.current?.setPage(0);
      navigationRef.current?.setScrollOffset(0);
      navigationRef.current?.setShowAll(null);
    },
    setInputFocused,
  );

  const { summaries, records, filteredRecords } = useWordsData(db, lesson, version, query);

  const navigation = useWordsNavigation(
    active,
    lesson,
    searchOpen,
    records.length,
    filteredRecords.length,
    () => setSearchOpen(true),
    `${lesson}-${version}`,
    setInputFocused,
  );

  navigationRef.current = navigation;

  const handleQueryChange = (value: string) => {
    setQuery(value);
    navigation.setPage(0);
    navigation.setScrollOffset(0);
  };

  if (lesson === null) {
    return <WordsSummary summaries={summaries} />;
  }

  if (records.length === 0) {
    return <WordsEmpty lesson={lesson} />;
  }

  return (
    <WordsTable
      lesson={lesson}
      query={query}
      searchOpen={searchOpen}
      records={records}
      filteredRecords={filteredRecords}
      navigation={navigation}
      contentWidth={contentWidth}
      onQueryChange={handleQueryChange}
      onSearchClose={() => setSearchOpen(false)}
      setInputFocused={setInputFocused}
    />
  );
}
