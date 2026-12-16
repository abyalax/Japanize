/**
 * Membaca file CSV kosakata menjadi Deck.
 *
 * CATATAN: bagian akses filesystem (findFiles/loadDeck) pakai node:fs — berlaku untuk
 * apps/cli. Saat versi web digarap (Phase web, saat ini "hold"), buat varian loader
 * yang menerima teks langsung (parseCsv sudah platform-agnostic) dibaca dari
 * File API / IndexedDB, bukan dari folder.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

import type { Card, Deck, Problem } from '@japanize/shared';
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

  const parseRow = (line: string): string[] => {
    const values: string[] = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        values.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    values.push(current.trim());
    return values;
  };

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

/** Cari 'kosakata.csv' di dalam folder. */
export function findFiles(folder: string): { csv: string } {
  const files = readdirSync(folder);
  const csv = files.find((f) => f.toLowerCase() === 'kosakata.csv');
  if (!csv) {
    throw new DataError(`Tidak menemukan file 'kosakata.csv' di: ${folder}`);
  }
  return { csv: join(folder, csv) };
}

function readTextFile(path: string): string {
  try {
    return readFileSync(path, 'utf-8').replace(/^\uFEFF/, '');
  } catch (err) {
    throw new DataError(`Gagal membaca ${basename(path)}: ${(err as Error).message}`);
  }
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

export interface LoadDeckOptions {
  strict?: boolean;
}

/** Muat Deck dari folder berisi kosakata.csv. */
export function loadDeck(path: string, options: LoadDeckOptions = {}): Deck {
  const strict = options.strict ?? true;
  let root = path;
  if (statSync(root).isFile()) root = dirname(root);

  const { csv: csvFile } = findFiles(root);
  const rows = parseCsv(readTextFile(csvFile));

  const deck: Deck = {
    root,
    csvFile,
    lessons: new Map(),
    problems: [],
  };

  // Group by lesson
  const byLesson = new Map<number, KosakataRow[]>();
  for (const row of rows) {
    if (!byLesson.has(row.lesson)) {
      byLesson.set(row.lesson, []);
    }
    byLesson.get(row.lesson)!.push(row);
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
