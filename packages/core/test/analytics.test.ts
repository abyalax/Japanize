import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newWordStat, recordAnswer, StatsStore, weakestFirst, weakness } from '../src/index.js';
import { fixtureCards } from './fixtures.js';

test('weakness: 0 bila belum pernah salah, rumus (salah+0.5)/(seen+1)', () => {
  assert.equal(weakness(undefined), 0);
  assert.equal(weakness({ ...newWordStat('k'), seen: 3, correct: 3 }), 0);
  assert.equal(weakness({ ...newWordStat('k'), seen: 3, correct: 1 }), 2.5 / 4);
});

test('recordAnswer tidak mengubah objek asal', () => {
  const base = newWordStat('k');
  const next = recordAnswer(base, true, new Date('2026-01-02T03:04:05Z'));
  assert.equal(base.seen, 0);
  assert.deepEqual([next.seen, next.correct, next.lastSeenAt], [1, 1, '2026-01-02T03:04:05.000Z']);
});

test('weakestFirst mengurutkan dari yang paling lemah', () => {
  const a = { ...newWordStat('a'), seen: 4, correct: 3 };
  const b = { ...newWordStat('b'), seen: 4, correct: 0 };
  const c = { ...newWordStat('c'), seen: 4, correct: 4 };
  assert.deepEqual(
    weakestFirst([a, c, b]).map((s) => s.cardKey),
    ['b', 'a', 'c'],
  );
});

test('StatsStore: record, weakCards, dirty tracking', () => {
  const cards = fixtureCards();
  const store = new StatsStore();
  const key = (i: number) => `${cards[i].lesson}|${cards[i].ja.replace(/\s+/g, '')}`;
  store.record(key(0), false);
  store.record(key(1), false);
  store.record(key(1), false);
  store.record(key(2), true);

  assert.equal(store.totalAnswers, 4);
  assert.equal(store.totalCorrect, 1);
  // kartu 1 salah 2x -> lebih lemah dari kartu 0 salah 1x; kartu 2 tidak lemah
  assert.deepEqual(
    store.weakCards(cards).map((c) => c.index),
    [cards[1].index, cards[0].index],
  );
  assert.equal(store.weakCards(cards, 1).length, 1);
  assert.equal(store.weakList(cards)[0].wrong, 2);

  assert.equal(store.drainDirty().length, 3);
  assert.equal(store.drainDirty().length, 0);
  store.record(key(0), true);
  assert.deepEqual(
    store.drainDirty().map((s) => s.cardKey),
    [key(0)],
  );
});

test('StatsStore memuat data awal tanpa menandainya dirty', () => {
  const store = new StatsStore([{ ...newWordStat('x'), seen: 2, correct: 1 }]);
  assert.equal(store.get('x')?.seen, 2);
  assert.equal(store.drainDirty().length, 0);
});
