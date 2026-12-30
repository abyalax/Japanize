import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { SeedSources } from '@/data/idb/seed';

const read = (name: string) => readFileSync(resolve(__dirname, '../../../data', name), 'utf-8');

export const seedFiles = (): SeedSources => ({
  vocabulary: read('kosakata.csv'),
  grammar: read('grammar.json'),
  sentences: read('lesson.json'),
  kanji: read('kanji.json'),
});
