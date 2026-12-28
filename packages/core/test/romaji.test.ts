import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toRomaji } from '../src/kana/index.js';

test('toRomaji: hiragana, youon, sokuon, dan vokal panjang katakana', () => {
  assert.equal(toRomaji('がくせい'), 'gakusei');
  assert.equal(toRomaji('かいしゃいん'), 'kaishain');
  assert.equal(toRomaji('がっこう'), 'gakkou');
  assert.equal(toRomaji('マッチ'), 'matchi');
  assert.equal(toRomaji('コーヒー'), 'koohii');
});

test('toRomaji: placeholder dan spasi diteruskan', () => {
  assert.equal(toRomaji('～さん'), '~san');
});

test('toRomaji: kanji membuat hasil null', () => {
  assert.equal(toRomaji('学生'), null);
});
