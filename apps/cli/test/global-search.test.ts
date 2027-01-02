import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CardRecord } from '@japanize/database';
import { resolveDirection, searchAllCards } from '../src/shared/lib/globalSearch';

const card = (ja: string, idn: string, jaVariants: string[] = [], idVariants: string[] = []): CardRecord =>
  ({ card: { ja, idn, jaVariants, idVariants } }) as unknown as CardRecord;

const DECK: CardRecord[] = [
  card('ねこ', 'kucing', [], ['kucing']),
  card('いぬ', 'anjing', [], ['anjing']),
  card('ねこじゃらし', 'rumput kucing', [], ['rumput kucing']),
  card('みず', 'air', [], ['air']),
  card('りんご', 'apel', [], ['apel']),
];

test('empty query returns every card in deck order', () => {
  const out = searchAllCards(DECK, '   ', 'id', 'ja-meaning');
  assert.equal(out.length, DECK.length);
  assert.deepEqual(
    out.map((r) => r.card.ja),
    DECK.map((r) => r.card.ja),
  );
});

test('ja-meaning direction matches on Japanese fields only', () => {
  const out = searchAllCards(DECK, 'ねこ', 'id', 'ja-meaning');
  assert.ok(out.some((r) => r.card.ja === 'ねこ'));
  assert.ok(!out.some((r) => r.card.ja === 'みず'));
});

test('meaning-ja direction matches on Indonesian fields', () => {
  const out = searchAllCards(DECK, 'kucing', 'id', 'meaning-ja');
  assert.ok(out.length >= 2, 'expected more than one result');
  assert.ok(out.some((r) => r.card.idn === 'kucing'));
});

test('returns every match, not a single result', () => {
  const many: CardRecord[] = Array.from({ length: 30 }, (_, i) => card(`ねこ${i}`, `kucing ${i}`));
  assert.equal(searchAllCards(many, 'ねこ', 'id', 'ja-meaning').length, 30);
});

test('no match returns an empty list', () => {
  assert.deepEqual(searchAllCards(DECK, 'zzzzqqq', 'id', 'meaning-ja'), []);
});

test('auto mode finds an Indonesian word typed in Latin letters', () => {
  const deck = [card('あなた', 'anda'), card('わたし', 'saya'), card('アンダ', 'andai')];
  const out = searchAllCards(deck, 'anda', 'id', 'auto');
  assert.equal(out[0].card.idn, 'anda', 'exact match must come first');
  assert.ok(out.some((r) => r.card.ja === 'あなた'));
});

test('auto mode searches Japanese when the query is kana', () => {
  assert.equal(resolveDirection('あなた', 'auto'), 'ja-meaning');
  assert.equal(resolveDirection('anda', 'auto'), 'meaning-ja');
  assert.equal(resolveDirection('anda', 'ja-meaning'), 'ja-meaning');
});

test('exact matches are listed before fuzzy matches', () => {
  const deck = [card('ねこじゃらし', 'rumput kucing'), card('ねこ', 'kucing')];
  const out = searchAllCards(deck, 'kucing', 'id', 'meaning-ja');
  assert.equal(out[0].card.idn, 'kucing');
});
