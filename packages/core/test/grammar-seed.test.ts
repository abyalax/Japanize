import assert from 'node:assert/strict';
import { test } from 'node:test';
import { allExamples, canonSentence, findPattern, GRAMMAR_SEED, matchesPattern, validatePattern } from '../src/grammar/index.js';

test('seed: semua pola valid (struktur, tokens == ja, signature cocok)', () => {
  const problems = GRAMMAR_SEED.flatMap((p) => validatePattern(p));
  assert.deepEqual(problems, []);
});

test('seed: id pola dan id contoh unik', () => {
  const patternIds = GRAMMAR_SEED.map((p) => p.id);
  assert.equal(new Set(patternIds).size, patternIds.length);
  const exampleIds = allExamples(GRAMMAR_SEED).map((e) => e.id);
  assert.equal(new Set(exampleIds).size, exampleIds.length);
});

test('canonSentence membuang spasi, tanda baca, dan melipat lebar-penuh', () => {
  assert.equal(canonSentence('あした しけんが ありますから、べんきょうします。'), 'あしたしけんがありますからべんきょうします');
  assert.equal(canonSentence('これは　ほん です？'), 'これはほんです');
  assert.equal(canonSentence('９じから５じまで'), '9じから5じまで');
});

test('matchesPattern: cocok dan tidak cocok', () => {
  const p = findPattern(GRAMMAR_SEED, 'n-wa-n-desu');
  assert.ok(p, 'Pattern n-wa-n-desu not found');
  assert.equal(matchesPattern(p, 'わたしはがくせいです'), true);
  assert.equal(matchesPattern(p, 'わたしがくせいはです'), false);
});
