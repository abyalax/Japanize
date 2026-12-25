import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canonJa, KANA_CHART, kanaEntries, kanaToRomaji, romajiToKana } from '../src/kana/index.js';

test('hiragana seion has 46 characters', () => {
  assert.equal(kanaEntries({ script: 'hiragana', group: 'seion' }).length, 46);
});

test('katakana is hiragana shifted by 0x60 for every entry', () => {
  const hira = kanaEntries({ script: 'hiragana' });
  const kata = kanaEntries({ script: 'katakana' });
  assert.equal(hira.length, kata.length);
  hira.forEach((h, i) => {
    assert.equal(kata[i].romaji, h.romaji);
    assert.equal(kata[i].kana.codePointAt(0), (h.kana.codePointAt(0) ?? 0) + 0x60);
  });
});

test('dakuon and handakuon sizes', () => {
  assert.equal(kanaEntries({ script: 'hiragana', group: 'dakuon' }).length, 20);
  assert.equal(kanaEntries({ script: 'hiragana', group: 'handakuon' }).length, 5);
  assert.equal(kanaEntries({ script: 'katakana', group: 'handakuon' }).length, 5);
});

test('youon entries are two characters with matching romaji', () => {
  const youon = kanaEntries({ script: 'hiragana', group: 'youon' });
  assert.equal(youon.length, 33);
  for (const e of youon) {
    assert.equal([...e.kana].length, 2);
  }
  assert.equal(kanaToRomaji('きゃ'), 'kya');
  assert.equal(kanaToRomaji('キャ'), 'kya');
});

test('romaji of known tricky kana', () => {
  assert.equal(kanaToRomaji('し'), 'shi');
  assert.equal(kanaToRomaji('ツ'), 'tsu');
  assert.equal(kanaToRomaji('ヲ'), 'wo');
  assert.equal(kanaToRomaji('ぢ'), 'ji');
  assert.equal(kanaToRomaji('x'), undefined);
});

test('chart romaji round-trips through romajiToKana for seion and youon', () => {
  for (const e of KANA_CHART.filter((x) => x.script === 'hiragana' && x.group !== 'dakuon')) {
    if (e.kana === 'ぢ') continue;
    assert.equal(canonJa(romajiToKana(e.romaji)), canonJa(e.kana), `${e.romaji} -> ${e.kana}`);
  }
});
