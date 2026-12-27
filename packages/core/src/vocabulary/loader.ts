/**
 * Membaca folder data kosakata menjadi Deck (khusus Node: CLI dan script).
 * Parsing-nya ada di deck.ts; web memakai `deckFromCsv` langsung.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

import type { Deck } from '@japanize/shared';
import { DataError, deckFromCsv } from './deck.js';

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
    return readFileSync(path, 'utf-8');
  } catch (err) {
    throw new DataError(`Gagal membaca ${basename(path)}: ${(err as Error).message}`);
  }
}

export interface LoadDeckOptions {
  strict?: boolean;
}

/** Muat Deck dari folder berisi kosakata.csv. */
export function loadDeck(path: string, options: LoadDeckOptions = {}): Deck {
  const _strict = options.strict ?? true;
  let root = path;
  if (statSync(root).isFile()) root = dirname(root);

  const { csv: csvFile } = findFiles(root);
  return deckFromCsv(readTextFile(csvFile), { root, csvFile });
}
