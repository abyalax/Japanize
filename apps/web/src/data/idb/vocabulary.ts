import { type Card, cardKey, type Deck, lessonNumbers } from '@japanize/shared';
import { CardError, type CardRecord, type NewCard, type VocabularyRepository } from '../types';
import { type CardRow, type Database, type WriteTransaction, write } from './schema';

function toCard({ lesson, index, ja, idn, jaVariants, idVariants }: CardRow): Card {
  return { lesson, index, ja, idn, jaVariants, idVariants };
}

const byPosition = (a: CardRow, b: CardRow) => a.lesson - b.lesson || a.index - b.index || (a.id ?? 0) - (b.id ?? 0);

/** Samakan store lessons dengan isi cards. */
async function syncLessons(tx: WriteTransaction): Promise<void> {
  const counts = new Map<number, number>();
  for (const row of await tx.objectStore('cards').getAll()) counts.set(row.lesson, (counts.get(row.lesson) ?? 0) + 1);
  const lessons = tx.objectStore('lessons');
  await lessons.clear();
  for (const [number, cardCount] of counts) await lessons.put({ number, cardCount });
}

/** Nomor kata buatan pengguna menyambung setelah kata dari file di pelajaran yang sama. */
async function renumberUserCards(tx: WriteTransaction): Promise<void> {
  const cards = tx.objectStore('cards');
  const rows = (await cards.getAll()).sort(byPosition);
  const last = new Map<number, number>();
  for (const row of rows.filter((r) => r.source === 'deck')) last.set(row.lesson, Math.max(row.index, last.get(row.lesson) ?? 0));
  for (const row of rows.filter((r) => r.source === 'user')) {
    const index = (last.get(row.lesson) ?? 0) + 1;
    last.set(row.lesson, index);
    await cards.put({ ...row, index });
  }
}

/** Dipakai juga oleh seed, di dalam transaksi yang lebih besar. */
export async function replaceDeck(tx: WriteTransaction, deck: Deck): Promise<void> {
  const cards = tx.objectStore('cards');
  const userIds = new Map<string, number>();
  for (const row of await cards.getAll()) {
    if (row.id === undefined) continue;
    if (row.source === 'deck') await cards.delete(row.id);
    else userIds.set(row.cardKey, row.id);
  }
  for (const number of lessonNumbers(deck)) {
    for (const card of deck.lessons.get(number) ?? []) {
      const key = cardKey(card);
      // kata yang sama persis dengan kata pengguna: versi file yang dipakai
      const id = userIds.get(key);
      await cards.put({ ...card, cardKey: key, source: 'deck', ...(id === undefined ? {} : { id }) });
    }
  }
  await renumberUserCards(tx);
  await syncLessons(tx);
}

async function findRow(tx: WriteTransaction, lesson: number, index: number): Promise<CardRow> {
  const rows = await tx.objectStore('cards').index('lesson').getAll(lesson);
  const row = rows.sort(byPosition).find((r) => r.index === index);
  if (!row) throw new CardError(`Word ${index} in lesson ${lesson} was not found.`);
  return row;
}

async function findUserRow(tx: WriteTransaction, lesson: number, index: number): Promise<CardRow & { id: number }> {
  const row = await findRow(tx, lesson, index);
  if (row.source !== 'user' || row.id === undefined) {
    throw new CardError('This word comes from the lesson files, so it cannot be changed here.');
  }
  return { ...row, id: row.id };
}

async function requireNewKey(tx: WriteTransaction, key: string, card: NewCard): Promise<void> {
  if (await tx.objectStore('cards').index('cardKey').getKey(key)) {
    throw new CardError(`“${card.ja}” is already in lesson ${card.lesson}.`);
  }
}

/** Penanda di store meta bahwa kata bawaan sudah diganti lewat import. */
export const CUSTOM_DECK_KEY = 'custom_deck';

export function createVocabularyRepository(db: Database, builtInDeck: () => Deck): VocabularyRepository {
  const getRows = async (lessons?: readonly number[]) => {
    const rows = await db.getAll('cards');
    const wanted = lessons?.length ? rows.filter((row) => lessons.includes(row.lesson)) : rows;
    return wanted.sort(byPosition);
  };

  return {
    importDeck: (deck) =>
      write(db, ['cards', 'lessons', 'meta'], async (tx) => {
        await replaceDeck(tx, deck);
        await tx.objectStore('meta').put({ key: CUSTOM_DECK_KEY, value: '1' });
      }),

    hasCustomDeck: async () => (await db.get('meta', CUSTOM_DECK_KEY)) !== undefined,

    async restoreBuiltInDeck() {
      const deck = builtInDeck();
      await write(db, ['cards', 'lessons', 'meta'], async (tx) => {
        await replaceDeck(tx, deck);
        await tx.objectStore('meta').delete(CUSTOM_DECK_KEY);
      });
    },

    async getLessonSummaries() {
      const [lessons, cards] = await Promise.all([db.getAll('lessons'), db.getAll('cards')]);
      return lessons.map(({ number, cardCount }) => ({
        number,
        cardCount,
        userCount: cards.filter((c) => c.lesson === number && c.source === 'user').length,
      }));
    },

    async getCardRecords(lessons): Promise<CardRecord[]> {
      return (await getRows(lessons)).map((row) => ({ key: row.cardKey, card: toCard(row), source: row.source }));
    },

    getCards: async (lessons) => (await getRows(lessons)).map(toCard),

    addCard: (card) =>
      write(db, ['cards', 'lessons'], async (tx) => {
        const key = cardKey({ ...card, index: 0 });
        await requireNewKey(tx, key, card);
        const rows = await tx.objectStore('cards').index('lesson').getAll(card.lesson);
        const next = { ...card, index: Math.max(0, ...rows.map((r) => r.index)) + 1 };
        await tx.objectStore('cards').add({ ...next, cardKey: key, source: 'user' });
        await syncLessons(tx);
        return next;
      }),

    updateCard: (lesson, index, next) =>
      write(db, ['cards', 'word_stats'], async (tx) => {
        const row = await findUserRow(tx, lesson, index);
        const card = { ...next, lesson, index };
        const key = cardKey(card);
        if (key !== row.cardKey) {
          await requireNewKey(tx, key, card);
          // statistik ikut pindah, kecuali kunci baru sudah punya statistik
          const stats = tx.objectStore('word_stats');
          const old = await stats.get(row.cardKey);
          if (old && !(await stats.get(key))) await stats.put({ ...old, cardKey: key });
          await stats.delete(row.cardKey);
        }
        await tx.objectStore('cards').put({ ...card, id: row.id, cardKey: key, source: 'user' });
        return card;
      }),

    deleteCard: (lesson, index) =>
      write(db, ['cards', 'lessons', 'word_stats'], async (tx) => {
        const row = await findUserRow(tx, lesson, index);
        await tx.objectStore('cards').delete(row.id);
        await tx.objectStore('word_stats').delete(row.cardKey);
        await syncLessons(tx);
        return toCard(row);
      }),
  };
}
