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
  arti_en?: string;
  verb_group?: string;
  dictionary_form?: string;
  time_type?: string;
  require_ni?: string;
}

/** Kolom yang wajib ada di header. Kolom lain boleh hadir atau tidak, dalam urutan apa pun. */
const REQUIRED_COLUMNS = ['id', 'word', 'arti', 'lesson'] as const;

/**
 * Parser kosakata.csv yang membaca kolom berdasarkan nama header, bukan posisi.
 * File lama (7 atau 11 kolom) tetap terbaca; kolom baru seperti `arti_en` opsional.
 */
function parseCsv(text: string): KosakataRow[] {
  const lines = text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .filter((l) => l.trim());
  if (lines.length === 0) {
    throw new DataError('CSV kosong');
  }

  const parseRow = (line: string): string[] => parseCsvLine(line).map((value) => value.trim());

  const header = parseRow(lines[0]).map((h) => h.toLowerCase());
  const column = new Map<string, number>();
  header.forEach((name, index) => {
    if (name && !column.has(name)) column.set(name, index);
  });
  for (const required of REQUIRED_COLUMNS) {
    if (!column.has(required)) {
      throw new DataError(`Header CSV tidak sesuai: kolom '${required}' tidak ada. Ditemukan: ${header.join(', ')}`);
    }
  }

  const rows: KosakataRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const values = parseRow(lines[i]);
    if (values.length > header.length) {
      throw new DataError(`Baris ${i + 1}: jumlah kolom tidak sesuai (header ${header.length}, got ${values.length})`);
    }
    const get = (name: string): string => {
      const index = column.get(name);
      return index === undefined ? '' : (values[index] ?? '');
    };
    const lessonNum = Number(get('lesson'));
    if (Number.isNaN(lessonNum)) {
      throw new DataError(`Baris ${i + 1}: lesson harus angka, got "${get('lesson')}"`);
    }
    const optional = (name: string): string | undefined => (column.has(name) ? get(name) : undefined);
    rows.push({
      id: get('id'),
      word: get('word'),
      category: get('category'),
      subcategory: get('subcategory'),
      arti: get('arti'),
      lesson: lessonNum,
      notes: get('notes'),
      arti_en: optional('arti_en'),
      verb_group: optional('verb_group'),
      dictionary_form: optional('dictionary_form'),
      time_type: optional('time_type'),
      require_ni: optional('require_ni'),
    });
  }
  return rows;
}

/** Bentuk jawaban Inggris: dipisah koma, huruf kecil, tanpa kosong. */
export function enVariants(raw: string): string[] {
  const parts = raw
    .split(',')
    .map((p) => p.trim().toLowerCase())
    .filter(Boolean);
  return [...new Set(parts)];
}

export function makeCard(lesson: number, index: number, jaRaw: string, idRaw: string | undefined, enRaw?: string): Card {
  const idStr = idRaw ?? '';
  const card: Card = {
    lesson,
    index,
    ja: squash(jaRaw),
    idn: squash(idStr),
    jaVariants: jaVariants(jaRaw),
    idVariants: idVariants(idStr),
  };
  const en = enRaw?.trim() ?? '';
  if (en) return { ...card, en: squash(en), enVariants: enVariants(en) };
  return card;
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
      cards.push(makeCard(lessonNum, i + 1, row.word, row.arti, row.arti_en));
    }
    deck.lessons.set(lessonNum, cards);
  }

  return deck;
}
