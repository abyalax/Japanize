import type { Key } from 'ink';
import { useCallback, useEffect, useRef, useState } from 'react';

/** How many suggestions are visible before the list starts scrolling. */
const WINDOW = 5;

interface Nav {
  selectedIndex: number;
  scrollOffset: number;
}

const TOP: Nav = { selectedIndex: 0, scrollOffset: 0 };

/**
 * Selection + scroll window for a command-suggestion list (shared by both command palettes).
 * The selection wraps around, and resets whenever the `suggestions` array identity changes.
 */
export function useSuggestionNav<T extends { path: readonly string[] }>(suggestions: readonly T[]) {
  const [nav, setNav] = useState<Nav>(TOP);
  const count = suggestions.length;
  const suggestionsRef = useRef(suggestions);

  const reset = useCallback(() => setNav(TOP), []);

  useEffect(() => {
    if (suggestionsRef.current !== suggestions) {
      suggestionsRef.current = suggestions;
      reset();
    }
  }, [suggestions, reset]);

  /**
   * Handles Tab (complete the selected command), Up and Down.
   * Returns true when the key was consumed; `complete` receives the text to put in the input.
   */
  const handleKey = (key: Key, complete: (text: string) => void): boolean => {
    if (key.tab && count > 0) {
      complete(`/${suggestions[nav.selectedIndex].path.join(' ')} `);
      reset();
      return true;
    }
    if (key.upArrow) {
      setNav(({ selectedIndex, scrollOffset }) => {
        const next = selectedIndex > 0 ? selectedIndex - 1 : count - 1;
        return { selectedIndex: next, scrollOffset: next < scrollOffset ? next : scrollOffset };
      });
      return true;
    }
    if (key.downArrow) {
      setNav(({ selectedIndex, scrollOffset }) => {
        const next = selectedIndex < count - 1 ? selectedIndex + 1 : 0;
        return { selectedIndex: next, scrollOffset: next >= scrollOffset + WINDOW ? next - (WINDOW - 1) : scrollOffset };
      });
      return true;
    }
    return false;
  };

  return {
    selectedIndex: nav.selectedIndex,
    scrollOffset: nav.scrollOffset,
    selected: suggestions[nav.selectedIndex] ?? null,
    reset,
    handleKey,
  };
}
