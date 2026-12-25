import assert from 'node:assert/strict';
import { test } from 'node:test';
import { kana, kanaQuiz } from '../src/index.js';

const entry = (k: string) => {
  const found = kana.KANA_CHART.find((e) => e.kana === k);
  assert.ok(found, `entry ${k} exists`);
  return found;
};

test('romaji answers are accepted regardless of case and spaces', () => {
  assert.equal(kanaQuiz.isCorrect(entry('し'), 'shi'), true);
  assert.equal(kanaQuiz.isCorrect(entry('し'), ' SHI '), true);
});

test('a different romanization is rejected', () => {
  assert.equal(kanaQuiz.isCorrect(entry('し'), 'si'), false);
  assert.equal(kanaQuiz.isCorrect(entry('あ'), 'i'), false);
});

test('kana answers are accepted for both scripts', () => {
  assert.equal(kanaQuiz.isCorrect(entry('あ'), 'あ'), true);
  assert.equal(kanaQuiz.isCorrect(entry('ア'), 'あ'), true);
  assert.equal(kanaQuiz.isCorrect(entry('あ'), 'い'), false);
});

test('an empty answer is never correct', () => {
  assert.equal(kanaQuiz.isCorrect(entry('あ'), '   '), false);
});

test('quiz pool has one entry per kana character', () => {
  const pool = kanaQuiz.quizPool();
  const kanas = new Set(pool.map((e) => e.kana));
  assert.equal(kanas.size, pool.length);
  assert.equal(pool.length, kana.KANA_CHART.length);
});

test('quiz pool respects the script filter', () => {
  const pool = kanaQuiz.quizPool({ script: 'katakana' });
  assert.ok(pool.every((e) => e.script === 'katakana'));
  assert.ok(pool.length > 0);
});

test('pickQuestions returns the requested count without repeats', () => {
  const pool = kanaQuiz.quizPool({ script: 'hiragana', group: 'seion' });
  const picked = kanaQuiz.pickQuestions(pool, 10, () => 0.42);
  assert.equal(picked.length, 10);
  assert.equal(new Set(picked.map((e) => e.kana)).size, 10);
});

test('pickQuestions never returns more than the pool holds', () => {
  const pool = kanaQuiz.quizPool({ script: 'hiragana', group: 'handakuon' });
  assert.equal(kanaQuiz.pickQuestions(pool, 50).length, pool.length);
});

test('summarize counts correct answers and rounds the percentage', () => {
  const a = (correct: boolean) => ({ entry: entry('あ'), typed: '', correct });
  assert.deepEqual(kanaQuiz.summarize([a(true), a(false), a(true)]), { total: 3, correct: 2, percent: 67 });
  assert.deepEqual(kanaQuiz.summarize([]), { total: 0, correct: 0, percent: 0 });
});
