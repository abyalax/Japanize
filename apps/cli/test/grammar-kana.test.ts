import assert from 'node:assert/strict';
import { test } from 'node:test';
import { kana } from '@japanize/core';
import { createTranslationExercise, judgeTranslation } from '@japanize/grammar';
import { bundledGrammar } from '../src/shared/lib/grammar';

const example = (id: string) => {
  const e = bundledGrammar()
    .flatMap((p) => p.examples)
    .find((e) => e.id === id);
  assert.ok(e, `Example ${id} not found`);
  return e;
};

test("id-ja dengan kana.canonJa: katakana dilipat, romaji diterima; 'wa' untuk は memberi tips partikel", () => {
  const ex = createTranslationExercise(example('n-wa-n-desu#1'), 'id-ja'); // わたしはがくせいです
  const canon = (s: string) => kana.canonJa(s, { romaji: true });
  assert.equal(judgeTranslation(ex, 'ワタシハガクセイデス', { canon }).verdict, 'correct');
  assert.equal(judgeTranslation(ex, 'watashi ha gakusei desu', { canon }).verdict, 'correct');
  const wa = judgeTranslation(ex, 'watashi wa gakusei desu', { canon });
  assert.equal(wa.verdict, 'close');
  assert.match(wa.message, /ha, へ = he, を = wo/);
});
