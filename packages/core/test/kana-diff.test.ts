import assert from 'node:assert/strict';
import { test } from 'node:test';
import { diffJa } from '../src/kana/index';

const marked = (parts: { text: string; differs: boolean }[]) => parts.map((p) => (p.differs ? `[${p.text}]` : p.text)).join('');

test('diffJa: menandai huruf yang berbeda di kedua sisi', () => {
  const diff = diffJa('わたしはあきます', 'わたしはおきます');
  assert.ok(diff);
  assert.equal(marked(diff.given), 'わたしは[あ]きます');
  assert.equal(marked(diff.expected), 'わたしは[お]きます');
});

test('diffJa: romaji ditampilkan sebagai kana; katakana dan tanda baca tidak dianggap beda', () => {
  const diff = diffJa('watashi ha akimasu', 'ワタシは、おきます');
  assert.ok(diff);
  assert.equal(marked(diff.expected), 'ワタシは、[お]きます');
});

test('diffJa: huruf yang hilang hanya ditandai di kunci', () => {
  const diff = diffJa('わたしおきます', 'わたしはおきます');
  assert.ok(diff);
  assert.equal(marked(diff.given), 'わたしおきます');
  assert.equal(marked(diff.expected), 'わたし[は]おきます');
});

test('diffJa: null bila sama atau terlalu berbeda', () => {
  assert.equal(diffJa('コーヒー', 'こおひい'), null);
  assert.equal(diffJa('ねこ', 'わたしはおきます'), null);
});
