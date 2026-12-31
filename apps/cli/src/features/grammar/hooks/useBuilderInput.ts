import type { BuilderPiece } from '@japanize/grammar';
import { useInput } from 'ink';
import { useMemo, useState } from 'react';
import { useSuggestionNav } from '../../../hooks/useSuggestionNav.js';
import { builderSuggestions, resolveBuilderInput } from '../lib/builderInput.js';

interface BuilderSessionInput {
  pieces: readonly BuilderPiece[];
  feedback: boolean;
  finished: boolean;
  pick: (id: number) => void;
  clear: () => void;
  undo: () => void;
  hint: () => void;
  skip: () => void;
  submit: () => void;
  next: () => void;
}

/** Input state and suggestion navigation for the grammar builder. */
export function useBuilderInput(session: BuilderSessionInput, paletteOpen: boolean) {
  const [value, setValue] = useState('');
  const suggestions = useMemo(
    () => builderSuggestions(value, session.pieces).map((text) => ({ path: [text] })),
    [value, session.pieces],
  );
  const nav = useSuggestionNav(suggestions);

  useInput((input, key) => {
    if (paletteOpen || session.finished) return;
    if (session.feedback) {
      if (key.return || input === ' ') session.next();
      return;
    }
    if (
      suggestions.length > 0 &&
      nav.handleKey(key, (completion) => {
        const previousWord = value.lastIndexOf(' ') + 1;
        setValue(`${value.slice(0, previousWord)}${completion.slice(1)}`);
      })
    )
      return;
    if (!value) {
      if (/^[1-9]$/.test(input)) {
        const piece = session.pieces[Number(input) - 1];
        if (piece) session.pick(piece.id);
      } else if (key.backspace || key.delete || input === 'u') session.undo();
      else if (input === 'c') session.clear();
      else if (input === 'h') session.hint();
      else if (input === 's') session.skip();
    }
  });

  const onSubmit = (raw: string) => {
    const text = raw.trim();
    if (!text) session.submit();
    else {
      const order = resolveBuilderInput(text, session.pieces);
      if (order) {
        session.clear();
        order.forEach(session.pick);
      }
    }
    setValue('');
    nav.reset();
  };

  return {
    value,
    setValue,
    onSubmit,
    suggestions: suggestions.map((item) => item.path[0] ?? ''),
    selectedIndex: nav.selectedIndex,
  };
}
