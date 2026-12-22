import { useInput } from 'ink';
import { useState } from 'react';
import type { WordsSearchState } from '../../components/words';

export function useWordsSearch(
  active: boolean,
  lesson: number | null,
  onResetNavigation: () => void,
  onInputFocusChange?: (focused: boolean) => void,
): WordsSearchState & {
  setQuery: (query: string) => void;
  setSearchOpen: (open: boolean) => void;
} {
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  useInput(
    (_input, key) => {
      if (key.escape) {
        if (query) setQuery('');
        else {
          setSearchOpen(false);
          onInputFocusChange?.(false);
        }
        onResetNavigation();
      }
      if (key.return) {
        setSearchOpen(false);
        onInputFocusChange?.(false);
        onResetNavigation();
      }
    },
    { isActive: active && lesson !== null && searchOpen },
  );

  return { query, searchOpen, setQuery, setSearchOpen };
}
