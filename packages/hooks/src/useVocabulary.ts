import { loadDeck } from '@japanize/core';
import type { Deck } from '@japanize/shared';
import { deckSize, lessonNumbers } from '@japanize/shared';
import { useEffect, useMemo, useState } from 'react';

export interface VocabularyState {
  deck: Deck | null;
  error: string | null;
  loading: boolean;
  lessonCount: number;
  cardCount: number;
}

/** Muat Deck dari folder data (lihat @japanize/core loadDeck). Dipakai Dashboard CLI. */
export function useVocabulary(dataDir: string | null): VocabularyState {
  const [deck, setDeck] = useState<Deck | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!dataDir) return;
    setLoading(true);
    setError(null);
    try {
      setDeck(loadDeck(dataDir));
    } catch (err) {
      setError((err as Error).message);
      setDeck(null);
    } finally {
      setLoading(false);
    }
  }, [dataDir]);

  return useMemo(
    () => ({
      deck,
      error,
      loading,
      lessonCount: deck ? lessonNumbers(deck).length : 0,
      cardCount: deck ? deckSize(deck) : 0,
    }),
    [deck, error, loading],
  );
}
