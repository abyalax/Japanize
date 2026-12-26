// Regression: the kana quiz pool must cover every group, in both scripts, when scope is "semua".
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { kanaQuiz } from '../src/index.js';

test('quiz pool "semua" includes hiragana and katakana from every group', () => {
  const chars = new Set(kanaQuiz.quizPool().map((e) => e.kana));
  // seion, dakuon, handakuon, youon in hiragana
  for (const ch of ['あ', 'が', 'ぱ', 'きゃ']) assert.ok(chars.has(ch), `missing hiragana ${ch}`);
  // seion, dakuon, handakuon, youon in katakana
  for (const ch of ['ア', 'ガ', 'パ', 'キャ']) assert.ok(chars.has(ch), `missing katakana ${ch}`);
});

test('scope hiragana and katakana are each a subset of "semua"', () => {
  const all = new Set(kanaQuiz.quizPool().map((e) => e.kana));
  const hira = kanaQuiz.quizPool({ script: 'hiragana' });
  const kata = kanaQuiz.quizPool({ script: 'katakana' });
  assert.ok(hira.length > 0 && kata.length > 0);
  for (const e of [...hira, ...kata]) assert.ok(all.has(e.kana));
  const inRange = (kana: string, lo: number, hi: number) => {
    const cp = kana.codePointAt(0) ?? -1;
    return cp >= lo && cp <= hi;
  };
  assert.ok(hira.every((e) => inRange(e.kana, 0x3040, 0x309f)));
  assert.ok(kata.every((e) => inRange(e.kana, 0x30a0, 0x30ff)));
});
