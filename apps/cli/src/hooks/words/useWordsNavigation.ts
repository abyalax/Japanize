import { useInput, useStdout } from 'ink';
import { useEffect, useState } from 'react';
import {
  WORDS_CHROME_ROWS,
  WORDS_PAGE_SIZE,
  type WordsNavigationCalculated,
  type WordsNavigationState,
} from '../../components/words/index.js';
import { contentHeightForRows } from '../../lib/layout.js';

export function useWordsNavigation(
  active: boolean,
  lesson: number | null,
  searchOpen: boolean,
  recordsLength: number,
  filteredRecordsLength: number,
  onOpenSearch: () => void,
  resetKey: string,
  onInputFocusChange?: (focused: boolean) => void,
): WordsNavigationState &
  WordsNavigationCalculated & {
    setPage: (page: number) => void;
    setScrollOffset: (offset: number) => void;
    setShowAll: (showAll: boolean | null) => void;
  } {
  const [page, setPage] = useState(0);
  const [scrollOffset, setScrollOffset] = useState(0);
  const [showAll, setShowAll] = useState<boolean | null>(null);
  const { stdout } = useStdout();

  // biome-ignore lint/correctness/useExhaustiveDependencies: resetKey used to trigger reset on lesson/version change
  useEffect(() => {
    setPage(0);
    setScrollOffset(0);
    setShowAll(null);
  }, [resetKey]);

  const fullList = showAll ?? recordsLength <= 100;
  const pages = Math.max(Math.ceil(filteredRecordsLength / WORDS_PAGE_SIZE), 1);
  const current = Math.min(page, pages - 1);
  const fullListRows = Math.max(1, contentHeightForRows(stdout.rows ?? 24) - WORDS_CHROME_ROWS);
  const maxScrollOffset = Math.max(0, filteredRecordsLength - fullListRows);

  useInput(
    (input, key) => {
      if (key.ctrl && input.toLowerCase() === 'f') {
        onOpenSearch();
        onInputFocusChange?.(true);
        setScrollOffset(0);
        setPage(0);
      } else if (fullList && (key.downArrow || input === 'j')) setScrollOffset((offset) => Math.min(offset + 1, maxScrollOffset));
      else if (fullList && (key.upArrow || input === 'k')) setScrollOffset((offset) => Math.max(offset - 1, 0));
      else if (key.rightArrow || input === 'n') setPage((p) => Math.min(p + 1, pages - 1));
      else if (key.leftArrow || input === 'p') setPage((p) => Math.max(p - 1, 0));
      else if (input.toLowerCase() === 'f') {
        setShowAll((value) => !(value ?? recordsLength <= 100));
        setScrollOffset(0);
      }
    },
    { isActive: active && lesson !== null && !searchOpen },
  );

  return {
    page,
    scrollOffset,
    showAll,
    fullList,
    pages,
    current,
    fullListRows,
    maxScrollOffset,
    setPage,
    setScrollOffset,
    setShowAll,
  };
}
