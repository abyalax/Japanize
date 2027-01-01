import { fill, SETTINGS_TEXT } from '@japanize/i18n';
import { useState } from 'react';
import { useRepositories } from '@/data/context';
import { DeckImportError, MAX_DECK_BYTES, parseDeckFile } from '@/data/deckImport';
import { exportProgressZip } from '@/data/exportProgress';
import { download } from '@/lib/download';
import { useMessages } from '@/lib/i18n';

export interface Notice {
  tone: 'success' | 'error';
  text: string;
}

/** Import deck, kembalikan deck bawaan, dan export progres. */
export function useDeckData(onDeckChanged: () => void) {
  const load = useRepositories();
  const text = useMessages(SETTINGS_TEXT);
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
    run(text.deckImportFailed, async () => {
      if (file.size > MAX_DECK_BYTES) throw new DeckImportError(text.deckTooLarge);
      const deck = parseDeckFile(await file.text(), file.name);
      const { vocabulary } = await load();
      await vocabulary.importDeck(deck);
      onDeckChanged();
      const words = [...deck.lessons.values()].reduce((sum, cards) => sum + cards.length, 0);
      return fill(text.imported, { n: words, file: file.name });
    });

  const restore = () =>
    run(text.restoreFailed, async () => {
      const { vocabulary } = await load();
      await vocabulary.restoreBuiltInDeck();
      onDeckChanged();
      return text.restored;
    });

  const exportProgress = () =>
    run(text.exportFailed, async () => {
      const zip = await exportProgressZip(await load());
      download(`japanize-progress-${new Date().toLocaleDateString('en-CA')}.zip`, zip, 'application/zip');
      return text.exported;
    });

  return { notice, busy, importFile, restore, exportProgress };
}
