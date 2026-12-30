import { useState } from 'react';
import { useRepositories } from '@/data/context';
import { DeckImportError, MAX_DECK_BYTES, parseDeckFile } from '@/data/deckImport';
import { exportProgressZip } from '@/data/exportProgress';
import { download } from '@/lib/download';

export interface Notice {
  tone: 'success' | 'error';
  text: string;
}

/** Import deck, kembalikan deck bawaan, dan export progres. */
export function useDeckData(onDeckChanged: () => void) {
  const load = useRepositories();
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (failure: string, task: () => Promise<string>) => {
    setBusy(true);
    setNotice(null);
    try {
      setNotice({ tone: 'success', text: await task() });
    } catch (error) {
      console.error(error);
      setNotice({ tone: 'error', text: error instanceof DeckImportError ? error.message : failure });
    } finally {
      setBusy(false);
    }
  };

  const importFile = (file: File) =>
    run('The deck could not be imported. Your words are unchanged.', async () => {
      if (file.size > MAX_DECK_BYTES) throw new DeckImportError('This file is too large for a deck (limit 2 MB).');
      const deck = parseDeckFile(await file.text(), file.name);
      const { vocabulary } = await load();
      await vocabulary.importDeck(deck);
      onDeckChanged();
      const words = [...deck.lessons.values()].reduce((sum, cards) => sum + cards.length, 0);
      return `Imported ${words} words from ${file.name}.`;
    });

  const restore = () =>
    run('The built-in words could not be restored.', async () => {
      const { vocabulary } = await load();
      await vocabulary.restoreBuiltInDeck();
      onDeckChanged();
      return 'Built-in words restored.';
    });

  const exportProgress = () =>
    run('Your progress could not be exported.', async () => {
      const zip = await exportProgressZip(await load());
      download(`japanize-progress-${new Date().toLocaleDateString('en-CA')}.zip`, zip, 'application/zip');
      return 'Progress exported as a ZIP file.';
    });

  return { notice, busy, importFile, restore, exportProgress };
}
