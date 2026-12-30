import { deckFromCsv } from '@japanize/core';
import { cardKey, type Deck, deckCards, deckSize } from '@japanize/shared';

export const MAX_DECK_BYTES = 2_000_000;

/** Pesan siap ditampilkan di UI. */
export class DeckImportError extends Error {}

function read(text: string, fileName: string): Deck {
  try {
    return deckFromCsv(text, { root: 'import', csvFile: fileName });
  } catch (error) {
    console.error(error);
    throw new DeckImportError('This file is not a valid deck. Expected columns: id,word,category,subcategory,arti,lesson,notes.');
  }
}

/** Parse dan validasi seluruh file sebelum ada yang ditulis: import menggantikan kata bawaan. */
export function parseDeckFile(text: string, fileName: string): Deck {
  const deck = read(text, fileName);
  if (deckSize(deck) === 0) throw new DeckImportError('This deck has no words.');
  const seen = new Set<string>();
  for (const card of deckCards(deck)) {
    if (!Number.isInteger(card.lesson) || card.lesson < 1) {
      throw new DeckImportError('Every word needs a lesson number of 1 or higher.');
    }
    if (!card.ja || !card.idn) throw new DeckImportError(`Lesson ${card.lesson} has a row with an empty word or meaning.`);
    const key = cardKey(card);
    if (seen.has(key)) throw new DeckImportError(`“${card.ja}” appears twice in lesson ${card.lesson}.`);
    seen.add(key);
  }
  return deck;
}
