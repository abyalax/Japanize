import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canonJa, romajiToKana } from '../src/kana/index.js';

const CASES: [string, string][] = [
  ['sensei', 'せんせい'],
  ['kenkyuusha', 'けんきゅうしゃ'],
  ['ginkouin', 'ぎんこういん'],
  ['konnichiwa', 'こんにちわ'],
  ['konna', 'こんな'],
  ['gakkou', 'がっこう'],
  ['matcha', 'まっちゃ'],
  ['tsukue', 'つくえ'],
  ['nihon go', 'にほん ご'],
  ['shinbun', 'しんぶん'],
  ['onna', 'おんな'],
  ["kan'i", 'かんい'],
  ['kyoo', 'きょお'],
  ['tōkyō', 'とうきょう'],
];

for (const [romaji, kana] of CASES) {
  test(`romajiToKana: ${romaji} -> ${kana}`, () => {
    assert.equal(romajiToKana(romaji), kana);
  });
}

test('katakana dan vokal panjang setara', () => {
  assert.equal(canonJa('コンピューター'), canonJa('konpyuutaa', { romaji: true }));
  assert.equal(canonJa('コンピューター'), canonJa('こんぴゅうたあ'));
  assert.equal(canonJa('コンピューター'), canonJa('konpyuuta-', { romaji: true }));
});

test('placeholder ～ dan spasi diabaikan', () => {
  assert.equal(canonJa('～　から　きました'), canonJa('karakimashita', { romaji: true }));
  assert.equal(canonJa('どうぞ　よろしく'), canonJa('douzo yoroshiku', { romaji: true }));
});

test('jawaban salah tetap berbeda', () => {
  assert.notEqual(canonJa('せんせい'), canonJa('sensee', { romaji: true }));
});

test('romaji hanya dikonversi bila diminta', () => {
  assert.equal(canonJa('sensei'), 'sensei');
  assert.equal(canonJa('sensei', { romaji: true }), 'せんせい');
});

test('teks non-ASCII tidak dianggap romaji', () => {
  assert.equal(canonJa('せんせいabc', { romaji: true }), 'せんせいabc');
});
