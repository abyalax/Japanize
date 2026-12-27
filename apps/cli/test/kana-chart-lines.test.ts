import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildKanaLines } from '../src/shared/lib/kanaChart';

test('hiragana chart has seion, dakuon, handakuon and youon sections', () => {
  const text = buildKanaLines('hiragana').join('\n');
  for (const title of ['Seion', 'Dakuon', 'Handakuon', 'Youon']) {
    assert.match(text, new RegExp(`^${title}$`, 'm'));
  }
});

test('hiragana rows place each kana under its vowel and consonant', () => {
  const lines = buildKanaLines('hiragana');
  const kRow = lines.find((l) => l.startsWith('k-'));
  assert.ok(kRow, 'k row exists');
  assert.match(kRow, /か ka/);
  assert.match(kRow, /き ki/);
  assert.match(kRow, /こ ko/);
  const aRow = lines.find((l) => l.startsWith('-'));
  assert.ok(aRow?.includes('あ a'), 'vowel row includes あ');
});

test('shared romaji cells list every kana that maps to them', () => {
  const dakuon = buildKanaLines('hiragana').join('\n');
  assert.match(dakuon, /じ ji \/ ぢ ji/);
  assert.match(dakuon, /ず zu \/ づ zu/);
});

test('standalone ん is shown in the vowel row', () => {
  const text = buildKanaLines('hiragana').join('\n');
  assert.match(text, /ん n/);
});

test('katakana chart uses katakana characters and romaji', () => {
  const text = buildKanaLines('katakana').join('\n');
  assert.match(text, /ツ tsu/);
  assert.match(text, /キャ kya/);
  assert.doesNotMatch(text, /か ka/);
});

test('youon section only uses a, u and o columns', () => {
  const lines = buildKanaLines('hiragana');
  const start = lines.indexOf('Youon');
  const header = lines[start + 1];
  assert.ok(header, 'youon header exists');
  assert.match(header, /^\s+a\s+u\s+o\s*$/);
});

test('showRomaji false keeps the kana grid but removes every romaji', () => {
  const text = buildKanaLines('hiragana', { showRomaji: false }).join('\n');
  assert.match(text, /か/);
  assert.match(text, /じ \/ ぢ/);
  assert.doesNotMatch(text, /か ka/);
  assert.doesNotMatch(text, /\bka\b/);
  assert.doesNotMatch(text, /\bshi\b/);
});
