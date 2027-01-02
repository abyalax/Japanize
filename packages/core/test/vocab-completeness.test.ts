import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import { deckFromCsv } from '../src/index.js';

/** Penjaga kelengkapan (P2): tiap kata di data/kosakata.csv wajib punya arti_en. */
describe('kelengkapan terjemahan kosakata', () => {
  const csv = readFileSync(resolve(import.meta.dirname, '../../../data/kosakata.csv'), 'utf-8');
  const deck = deckFromCsv(csv, { root: 'data', csvFile: 'kosakata.csv' });
  const cards = [...deck.lessons.values()].flat();

  it('semua kata punya arti bahasa Inggris', () => {
    const missing = cards.filter((c) => !c.en).map((c) => `${c.lesson}|${c.ja}`);
    assert.deepEqual(missing, []);
  });

  it('setiap pelajaran 1-9 tercakup', () => {
    for (let lesson = 1; lesson <= 9; lesson++) {
      assert.ok((deck.lessons.get(lesson)?.length ?? 0) > 0, `pelajaran ${lesson} kosong`);
    }
  });
});
