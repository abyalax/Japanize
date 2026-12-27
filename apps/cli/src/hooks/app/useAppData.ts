import { resolve } from 'node:path';
import { loadDeck } from '@japanize/core/node';
import { getCards, importDeck, loadSettings, saveSettings } from '@japanize/database';
import { useProgress, useVocabulary } from '@japanize/hooks';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AppContext } from '../../shared/lib/db';
import { createProgressRepository } from '../../shared/lib/repositories';

interface MutableValue<T> {
  current: T;
}

interface UseAppDataOptions {
  app: AppContext;
  dataDirRef: MutableValue<string | null>;
  locationKey: string;
}

export function useAppData({ app, dataDirRef, locationKey }: UseAppDataOptions) {
  const [dataDir, setDataDir] = useState<string | null>(app.dataDir);
  dataDirRef.current = dataDir;

  const effectiveApp = useMemo(() => ({ ...app, dataDir }), [app, dataDir]);
  const vocab = useVocabulary(dataDir, loadDeck);
  const progressRepository = useMemo(() => createProgressRepository(app.db), [app.db]);
  const progress = useProgress(progressRepository);

  const [cardsVersion, setCardsVersion] = useState(0);
  const [settingsVersion, setSettingsVersion] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: <cardsVersion/settingsVersion intentionally trigger settings reloads.>
  const settings = useMemo(() => loadSettings(app.db), [app.db, cardsVersion, settingsVersion, locationKey]);

  const imported = useRef(false);

  useEffect(() => {
    if (!vocab.deck || imported.current) return;

    importDeck(app.db, vocab.deck);
    imported.current = true;
    setCardsVersion((version) => version + 1);
    progress.refresh();
  }, [vocab.deck, app.db, progress]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: <cardsVersion intentionally triggers card reload after deck changes.>
  const cards = useMemo(() => getCards(app.db), [app.db, cardsVersion]);

  const lessonCount = useMemo(() => new Set(cards.map((card) => card.lesson)).size, [cards]);

  const toggleHideRomaji = useCallback(() => {
    const current = loadSettings(app.db);
    saveSettings(app.db, {
      ...current,
      hideRomaji: !current.hideRomaji,
    });
    setSettingsVersion((version) => version + 1);
  }, [app.db]);

  const reloadDeck = useCallback(
    (dir?: string) => {
      if (dir) setDataDir(resolve(dir));
      imported.current = false;
      setCardsVersion((version) => version + 1);
      progress.refresh();
    },
    [progress],
  );

  return {
    effectiveApp,
    dataDir,
    vocab,
    progress,
    settings,
    cards,
    lessonCount,
    cardsVersion,
    setCardsVersion,
    toggleHideRomaji,
    reloadDeck,
  };
}
