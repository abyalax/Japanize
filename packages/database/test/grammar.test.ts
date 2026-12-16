import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { GrammarPattern } from '@japanize/shared';
import {
  getGrammarMistakes,
  getGrammarPatterns,
  getPatternStats,
  openDatabase,
  recordGrammarAttempt,
  seedGrammar,
} from '../src/index.js';

function pattern(id: string, n = 1): GrammarPattern {
  return {
    id,
    title: `Pola ${id}`,
    formula: 'A + B',
    level: 'N5',
    explanation: 'contoh',
    signature: 'x',
    examples: Array.from({ length: n }, (_, i) => ({
      id: `${id}#${i + 1}`,
      patternId: id,
      ja: 'あいう。',
      idn: 'contoh',
      tokens: ['あ', 'い', 'う'],
      acceptOrders: [['い', 'あ', 'う']],
    })),
  };
}

test('seedGrammar: simpan, baca ulang, idempotent, dan hapus pola yang hilang', () => {
  const db = openDatabase(':memory:');
  const seed = [pattern('a', 2), pattern('b')];

  assert.equal(seedGrammar(db, seed), true);
  assert.equal(seedGrammar(db, seed), false, 'seed yang sama tidak menulis ulang');

  const loaded = getGrammarPatterns(db);
  assert.deepEqual(
    loaded.map((p) => p.id),
    ['a', 'b'],
  );
  assert.equal(loaded[0].examples.length, 2);
  assert.deepEqual(loaded[0].examples[0].tokens, ['あ', 'い', 'う']);
  assert.deepEqual(loaded[0].examples[0].acceptOrders, [['い', 'あ', 'う']]);
  assert.equal(loaded[0].examples[0].jaAnswers, undefined);

  // pola b dihapus dari seed -> hilang dari DB beserta contohnya
  assert.equal(seedGrammar(db, [pattern('a', 2)]), true);
  assert.deepEqual(
    getGrammarPatterns(db).map((p) => p.id),
    ['a'],
  );
  const orphan = db.prepare("SELECT COUNT(*) AS n FROM grammar_examples WHERE pattern_id = 'b'").get() as { n: number };
  assert.equal(orphan.n, 0);
});

test('recordGrammarAttempt: statistik per pola + log kesalahan, bertahan saat re-seed', () => {
  const db = openDatabase(':memory:');
  seedGrammar(db, [pattern('a')]);

  recordGrammarAttempt(db, {
    patternId: 'a',
    exampleId: 'a#1',
    exercise: 'builder',
    verdict: 'correct',
    givenText: 'あいう',
    expectedText: 'あいう',
  });
  recordGrammarAttempt(db, {
    patternId: 'a',
    exampleId: 'a#1',
    exercise: 'builder',
    verdict: 'wrong',
    mistakeKind: 'order',
    givenText: 'いうあ',
    expectedText: 'あいう',
  });
  recordGrammarAttempt(db, {
    patternId: 'a',
    exampleId: 'a#1',
    exercise: 'translate-id-ja',
    verdict: 'skipped',
    givenText: '',
    expectedText: 'あいう',
  });

  assert.deepEqual(
    getPatternStats(db).map(({ lastSeenAt: _t, ...rest }) => rest),
    [{ patternId: 'a', seen: 3, correct: 1 }],
  );

  const mistakes = getGrammarMistakes(db);
  assert.equal(mistakes.length, 2, 'yang benar tidak masuk log kesalahan');
  assert.equal(mistakes[0].kind, 'skipped', 'terbaru lebih dulu');
  assert.equal(mistakes[1].kind, 'order');
  assert.equal(getGrammarMistakes(db, { patternId: 'zzz' }).length, 0);

  // re-seed dengan perubahan isi tidak menghapus statistik / kesalahan
  seedGrammar(db, [{ ...pattern('a'), title: 'Judul baru' }]);
  assert.equal(getPatternStats(db)[0].seen, 3);
  assert.equal(getGrammarMistakes(db).length, 2);
  assert.equal(getGrammarPatterns(db)[0].title, 'Judul baru');
});
