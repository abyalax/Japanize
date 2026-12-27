/**
 * Membangun Deck dari teks kosakata.csv. Murni (tanpa node:*), aman untuk browser.
 * Pembacaan dari folder ada di loader.ts, diekspor lewat `@japanize/core/node`.
 */

import { type Card, type Deck, parseCsvLine } from '@japanize/shared';
import { idVariants, jaVariants, squash } from './text.js';

export class DataError extends Error {}

interface KosakataRow {
  id: string;
  word: string;
  category: string;
  subcategory: string;
  arti: string;
  lesson: number;
  notes: string;
}

/** Simple CSV parser for kosakata.csv format - handles quoted fields */
function parseCsv(text: string): KosakataRow[] {
  const lines = text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .filter((l) => l.trim());
  if (lines.length === 0) {
    throw new DataError('CSV kosong');
  }

  const parseRow = (line: string): string[] => parseCsvLine(line).map((value) => value.trim());

  const header = parseRow(lines[0]);
  const expectedHeader = ['id', 'word', 'category', 'subcategory', 'arti', 'lesson', 'notes'];
  if (header.length !== expectedHeader.length || !header.every((h, i) => h === expectedHeader[i])) {
    throw new DataError(`Header CSV tidak sesuai. Expected: ${expectedHeader.join(', ')}, Got: ${header.join(', ')}`);
  }

  const rows: KosakataRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const values = parseRow(lines[i]);
    if (values.length !== 7) {
      throw new DataError(`Baris ${i + 1}: jumlah kolom tidak sesuai (expected 7, got ${values.length})`);
    }
    const lessonNum = Number(values[5]);
    if (Number.isNaN(lessonNum)) {
      throw new DataError(`Baris ${i + 1}: lesson harus angka, got "${values[5]}"`);
    }
    rows.push({
      id: values[0],
      word: values[1],
      category: values[2],
      subcategory: values[3],
      arti: values[4],
      lesson: lessonNum,
      notes: values[6],
    });
  }
  return rows;
}

export function makeCard(lesson: number, index: number, jaRaw: string, idRaw: string | undefined): Card {
  const idStr = idRaw ?? '';
  return {
    lesson,
    index,
    ja: squash(jaRaw),
    idn: squash(idStr),
    jaVariants: jaVariants(jaRaw),
    idVariants: idVariants(idStr),
  };
}

export interface DeckSource {
  root: string;
  csvFile: string;
}

/** Deck dari isi CSV (BOM di awal diabaikan). `source` hanya label asal data. */
export function deckFromCsv(text: string, source: DeckSource): Deck {
  const rows = parseCsv(text.replace(/^\uFEFF/, ''));

  const deck: Deck = {
    root: source.root,
    csvFile: source.csvFile,
    lessons: new Map(),
    problems: [],
  };

  // Group by lesson
  const byLesson = new Map<number, KosakataRow[]>();
  for (const row of rows) {
    if (!byLesson.has(row.lesson)) {
      byLesson.set(row.lesson, []);
    }
    byLesson.get(row.lesson)?.push(row);
  }

  // Create cards for each lesson
  for (const [lessonNum, lessonRows] of [...byLesson.entries()].sort((a, b) => a[0] - b[0])) {
    const cards: Card[] = [];
    for (let i = 0; i < lessonRows.length; i++) {
      const row = lessonRows[i];
      cards.push(makeCard(lessonNum, i + 1, row.word, row.arti));
    }
    deck.lessons.set(lessonNum, cards);
  }

  return deck;
}
