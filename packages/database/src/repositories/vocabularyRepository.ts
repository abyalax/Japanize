import type { Card, CardSource, Deck } from '@japanize/shared';
import { cardKey, lessonNumbers } from '@japanize/shared';
import type { DB } from '../client.js';

/** Kesalahan operasi kata (pesan sudah berbahasa Indonesia, siap ditampilkan). */
export class CardError extends Error {}

/** Kartu baru: nomor urut (`index`) diisi otomatis oleh repository. */
export type NewCard = Omit<Card, 'index'>;

export interface CardRecord {
  key: string;
  card: Card;
  source: CardSource;
}

export interface LessonSummary {
  number: number;
  cardCount: number;
  /** jumlah kata yang ditambah pengguna lewat /add */
  userCount: number;
}

interface CardRow {
  card_key: string;
  lesson: number;
  idx: number;
  ja: string;
  idn: string;
  ja_variants: string;
  id_variants: string;
  en: string;
  en_variants: string;
  source: CardSource;
}

function rowToCard(row: CardRow): Card {
  const card: Card = {
    lesson: row.lesson,
    index: row.idx,
    ja: row.ja,
    idn: row.idn,
    jaVariants: JSON.parse(row.ja_variants),
    idVariants: JSON.parse(row.id_variants),
  };
  if (!row.en) return card;
  return { ...card, en: row.en, enVariants: JSON.parse(row.en_variants) };
}

/** Nilai kolom arti_en untuk disimpan: kosong bila kartu belum punya terjemahan Inggris. */
function englishColumns(card: Pick<Card, 'en' | 'enVariants'>): { en: string; en_variants: string } {
  return { en: card.en ?? '', en_variants: JSON.stringify(card.enVariants ?? []) };
}

function rowToRecord(row: CardRow): CardRecord {
  return { key: row.card_key, card: rowToCard(row), source: row.source };
}

/** Selaraskan tabel lessons dengan isi tabel cards: hapus pelajaran kosong, hitung ulang jumlah kata. */
function syncLessons(db: DB): void {
  db.prepare('DELETE FROM lessons WHERE number NOT IN (SELECT DISTINCT lesson FROM cards)').run();
  db.prepare('UPDATE lessons SET card_count = (SELECT COUNT(*) FROM cards WHERE cards.lesson = lessons.number)').run();
}

/** Nomor urut kata buatan pengguna selalu menyambung setelah kata dari file di pelajaran yang sama. */
function renumberUserCards(db: DB): void {
  const lessons = db.prepare("SELECT DISTINCT lesson FROM cards WHERE source = 'user'").all() as {
    lesson: number;
  }[];
  const maxDeck = db.prepare("SELECT COALESCE(MAX(idx), 0) AS n FROM cards WHERE lesson = ? AND source = 'deck'");
  const users = db.prepare("SELECT id FROM cards WHERE lesson = ? AND source = 'user' ORDER BY idx, id");
  const setIdx = db.prepare('UPDATE cards SET idx = ? WHERE id = ?');
  for (const { lesson } of lessons) {
    let next = (maxDeck.get(lesson) as { n: number }).n + 1;
    for (const { id } of users.all(lesson) as { id: number }[]) setIdx.run(next++, id);
  }
}

/**
 * Sinkronkan Deck (hasil @japanize/core loadDeck) ke SQLite.
 *
 * Kata bersumber file (`source = 'deck'`) diganti seluruhnya; kata buatan pengguna (`/add`) dipertahankan.
 * Bila sebuah kata dari file kini sama persis (kunci) dengan kata buatan pengguna, versi file yang dipakai.
 */
export function importDeck(db: DB, deck: Deck): void {
  const tx = db.transaction(() => {
    db.prepare("DELETE FROM cards WHERE source = 'deck'").run();

    const insertLesson = db.prepare('INSERT INTO lessons (number, card_count) VALUES (?, 0) ON CONFLICT(number) DO NOTHING');
    const upsertCard = db.prepare(`
      INSERT INTO cards (card_key, lesson, idx, ja, idn, ja_variants, id_variants, en, en_variants, source)
      VALUES (@cardKey, @lesson, @idx, @ja, @idn, @jaVariants, @idVariants, @en, @en_variants, 'deck')
      ON CONFLICT(card_key) DO UPDATE SET
        lesson = excluded.lesson, idx = excluded.idx, ja = excluded.ja, idn = excluded.idn,
        ja_variants = excluded.ja_variants, id_variants = excluded.id_variants,
        en = excluded.en, en_variants = excluded.en_variants, source = 'deck'
    `);

    for (const number of lessonNumbers(deck)) {
      insertLesson.run(number);
      for (const card of deck.lessons.get(number) ?? []) {
        upsertCard.run({
          cardKey: cardKey(card),
          lesson: card.lesson,
          idx: card.index,
          ja: card.ja,
          idn: card.idn,
          jaVariants: JSON.stringify(card.jaVariants),
          idVariants: JSON.stringify(card.idVariants),
          ...englishColumns(card),
        });
      }
    }
    renumberUserCards(db);
    syncLessons(db);
  });
  tx();
}

export function getLessonNumbers(db: DB): number[] {
  const rows = db.prepare('SELECT number FROM lessons ORDER BY number').all() as { number: number }[];
  return rows.map((r) => r.number);
}

export function getLessonSummaries(db: DB): LessonSummary[] {
  const rows = db
    .prepare(
      `SELECT l.number AS number, l.card_count AS cardCount,
              (SELECT COUNT(*) FROM cards c WHERE c.lesson = l.number AND c.source = 'user') AS userCount
       FROM lessons l ORDER BY l.number`,
    )
    .all() as LessonSummary[];
  return rows;
}

/** Kata beserta asalnya (deck/user), urut pelajaran lalu nomor urut. */
export function getCardRecords(db: DB, lessons?: readonly number[]): CardRecord[] {
  if (!lessons || lessons.length === 0) {
    const rows = db.prepare('SELECT * FROM cards ORDER BY lesson, idx, id').all() as CardRow[];
    return rows.map(rowToRecord);
  }
  const placeholders = lessons.map(() => '?').join(',');
  const rows = db
    .prepare(`SELECT * FROM cards WHERE lesson IN (${placeholders}) ORDER BY lesson, idx, id`)
    .all(...lessons) as CardRow[];
  return rows.map(rowToRecord);
}

export function getCards(db: DB, lessons?: readonly number[]): Card[] {
  return getCardRecords(db, lessons).map((r) => r.card);
}

export function countCards(db: DB): number {
  const row = db.prepare('SELECT COUNT(*) AS n FROM cards').get() as { n: number };
  return row.n;
}

// --------------------------------------------------------------------------------------
// CRUD kata buatan pengguna (P1.1.2)
// --------------------------------------------------------------------------------------

function findRow(db: DB, lesson: number, index: number): CardRow {
  const row = db.prepare('SELECT * FROM cards WHERE lesson = ? AND idx = ? ORDER BY id LIMIT 1').get(lesson, index) as
    | CardRow
    | undefined;
  if (!row) throw new CardError(`Kata ${index} di pelajaran ${lesson} tidak ditemukan (lihat /words ${lesson}).`);
  return row;
}

function requireUserCard(row: CardRow): void {
  if (row.source !== 'user') {
    throw new CardError('Kata ini berasal dari file data — ubah/hapus lewat file markdown-nya, bukan dari aplikasi.');
  }
}

function keyExists(db: DB, key: string): boolean {
  return db.prepare('SELECT 1 FROM cards WHERE card_key = ?').get(key) !== undefined;
}

/** Tambah kata baru ke pelajaran `card.lesson` (dibuat bila belum ada). Mengembalikan kartu dengan nomor urut barunya. */
export function addCard(db: DB, card: NewCard): Card {
  const key = cardKey({ ...card, index: 0 });
  const tx = db.transaction((): Card => {
    if (keyExists(db, key)) {
      throw new CardError(`Kata '${card.ja}' sudah ada di pelajaran ${card.lesson}.`);
    }
    db.prepare('INSERT INTO lessons (number, card_count) VALUES (?, 0) ON CONFLICT(number) DO NOTHING').run(card.lesson);
    const { n } = db.prepare('SELECT COALESCE(MAX(idx), 0) + 1 AS n FROM cards WHERE lesson = ?').get(card.lesson) as {
      n: number;
    };
    db.prepare(
      `INSERT INTO cards (card_key, lesson, idx, ja, idn, ja_variants, id_variants, en, en_variants, source)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'user')`,
    ).run(
      key,
      card.lesson,
      n,
      card.ja,
      card.idn,
      JSON.stringify(card.jaVariants),
      JSON.stringify(card.idVariants),
      englishColumns(card).en,
      englishColumns(card).en_variants,
    );
    syncLessons(db);
    return { ...card, index: n };
  });
  return tx();
}

/** Ubah kata buatan pengguna (pelajaran & nomor urut tetap). Statistik kata ikut pindah bila kuncinya berubah. */
export function updateCard(db: DB, lesson: number, index: number, next: NewCard): Card {
  const tx = db.transaction((): Card => {
    const row = findRow(db, lesson, index);
    requireUserCard(row);
    const newKey = cardKey({ ...next, lesson, index });
    if (newKey !== row.card_key && keyExists(db, newKey)) {
      throw new CardError(`Kata '${next.ja}' sudah ada di pelajaran ${lesson}.`);
    }
    const en = englishColumns(next);
    db.prepare(
      'UPDATE cards SET card_key = ?, ja = ?, idn = ?, ja_variants = ?, id_variants = ?, en = ?, en_variants = ? WHERE card_key = ?',
    ).run(
      newKey,
      next.ja,
      next.idn,
      JSON.stringify(next.jaVariants),
      JSON.stringify(next.idVariants),
      en.en,
      en.en_variants,
      row.card_key,
    );

    if (newKey !== row.card_key) {
      const hasStat = db.prepare('SELECT 1 FROM word_stats WHERE card_key = ?').get(newKey) !== undefined;
      if (hasStat) db.prepare('DELETE FROM word_stats WHERE card_key = ?').run(row.card_key);
      else db.prepare('UPDATE word_stats SET card_key = ? WHERE card_key = ?').run(newKey, row.card_key);
    }
    return { ...next, lesson, index };
  });
  return tx();
}

/** Hapus kata buatan pengguna beserta statistiknya. Nomor urut kata lain tidak berubah. */
export function deleteCard(db: DB, lesson: number, index: number): Card {
  const tx = db.transaction((): Card => {
    const row = findRow(db, lesson, index);
    requireUserCard(row);
    db.prepare('DELETE FROM cards WHERE card_key = ?').run(row.card_key);
    db.prepare('DELETE FROM word_stats WHERE card_key = ?').run(row.card_key);
    syncLessons(db);
    return rowToCard(row);
  });
  return tx();
}
