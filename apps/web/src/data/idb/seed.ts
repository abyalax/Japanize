import { deckFromCsv } from '@japanize/core';
import { loadGrammarFromJson } from '@japanize/grammar';
import { loadPolaFromJson } from '@japanize/sentences';
import type { Deck } from '@japanize/shared';
import { replaceGrammar } from './grammar';
import { type Database, write } from './schema';
import { CUSTOM_DECK_KEY, replaceDeck } from './vocabulary';

/** Isi mentah file di folder data/. */
export interface SeedSources {
  vocabulary: string;
  grammar: string;
  sentences: string;
  /** dibaca langsung dari teks ini, tidak disalin ke IndexedDB */
  kanji: string;
}

const HASH_KEY = 'seed_hash';

export function builtInDeck(vocabulary: string): Deck {
  return deckFromCsv(vocabulary, { root: 'data', csvFile: 'kosakata.csv' });
}

/** FNV-1a: cukup untuk mendeteksi perubahan isi file. */
function hash(text: string): string {
  let value = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 0x01000193);
  return (value >>> 0).toString(16);
}

/**
 * Isi database dari data bawaan, hanya bila isinya berubah. Satu transaksi: gagal berarti data lama utuh.
 * @returns true bila ada yang ditulis
 */
export async function seedDatabase(db: Database, sources: SeedSources): Promise<boolean> {
  const { vocabulary, grammar: grammarText, sentences: sentenceText } = sources;
  const next = hash(JSON.stringify({ vocabulary, grammar: grammarText, sentences: sentenceText }));
  if ((await db.get('meta', HASH_KEY))?.value === next) return false;

  // parsing dan validasi dulu: transaksi IDB tidak boleh menunggu hal lain
  const deck = builtInDeck(sources.vocabulary);
  const grammar = loadGrammarFromJson(sources.grammar);
  const sentences = loadPolaFromJson(sources.sentences);

  const stores = ['meta', 'cards', 'lessons', 'grammar_patterns', 'grammar_examples', 'sentence_patterns'] as const;
  await write(db, [...stores], async (tx) => {
    // deck hasil import milik pengguna: pembaruan data bawaan tidak boleh menimpanya
    if (!(await tx.objectStore('meta').get(CUSTOM_DECK_KEY))) await replaceDeck(tx, deck);
    await replaceGrammar(tx, grammar);
    await tx.objectStore('sentence_patterns').clear();
    for (const [position, pattern] of sentences.entries()) {
      await tx.objectStore('sentence_patterns').put({ position, pattern });
    }
    await tx.objectStore('meta').put({ key: HASH_KEY, value: next });
  });
  return true;
}
