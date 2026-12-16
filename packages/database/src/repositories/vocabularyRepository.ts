import type { Card, Deck } from "@japanize/shared";
import { cardKey, lessonNumbers } from "@japanize/shared";
import type { DB } from "../client.js";

/** Simpan seluruh Deck (hasil @japanize/core loadDeck) ke SQLite, replace isi lama. */
export function importDeck(db: DB, deck: Deck): void {
  const tx = db.transaction(() => {
    db.prepare("DELETE FROM cards").run();
    db.prepare("DELETE FROM lessons").run();

    const insertLesson = db.prepare(
      "INSERT INTO lessons (number, card_count) VALUES (@number, @count)",
    );
    const insertCard = db.prepare(`
      INSERT INTO cards (card_key, lesson, idx, ja, idn, ja_variants, id_variants)
      VALUES (@cardKey, @lesson, @idx, @ja, @idn, @jaVariants, @idVariants)
    `);

    for (const number of lessonNumbers(deck)) {
      const cards = deck.lessons.get(number) ?? [];
      insertLesson.run({ number, count: cards.length });
      for (const card of cards) {
        insertCard.run({
          cardKey: cardKey(card),
          lesson: card.lesson,
          idx: card.index,
          ja: card.ja,
          idn: card.idn,
          jaVariants: JSON.stringify(card.jaVariants),
          idVariants: JSON.stringify(card.idVariants),
        });
      }
    }
  });
  tx();
}

interface CardRow {
  card_key: string;
  lesson: number;
  idx: number;
  ja: string;
  idn: string;
  ja_variants: string;
  id_variants: string;
}

function rowToCard(row: CardRow): Card {
  return {
    lesson: row.lesson,
    index: row.idx,
    ja: row.ja,
    idn: row.idn,
    jaVariants: JSON.parse(row.ja_variants),
    idVariants: JSON.parse(row.id_variants),
  };
}

export function getLessonNumbers(db: DB): number[] {
  const rows = db.prepare("SELECT number FROM lessons ORDER BY number").all() as { number: number }[];
  return rows.map((r) => r.number);
}

export function getCards(db: DB, lessons?: number[]): Card[] {
  if (!lessons || lessons.length === 0) {
    const rows = db.prepare("SELECT * FROM cards ORDER BY lesson, idx").all() as CardRow[];
    return rows.map(rowToCard);
  }
  const placeholders = lessons.map(() => "?").join(",");
  const rows = db
    .prepare(`SELECT * FROM cards WHERE lesson IN (${placeholders}) ORDER BY lesson, idx`)
    .all(...lessons) as CardRow[];
  return rows.map(rowToCard);
}

export function countCards(db: DB): number {
  const row = db.prepare("SELECT COUNT(*) AS n FROM cards").get() as { n: number };
  return row.n;
}
