import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { WordStat } from '@japanize/shared';
import { DAY_MS, dueStats, initialState, isDue, isNew, qualityFor, review, sm2Step } from '../src/srs/index.js';

const stat = (over: Partial<WordStat> = {}): WordStat => ({
  cardKey: 'k',
  seen: 0,
  correct: 0,
  lastSeenAt: null,
  dueAt: null,
  ease: 2.5,
  intervalDays: 0,
  reps: 0,
  ...over,
});

const approx = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} ≠ ${expected}`);

test('sm2: lulus berturut-turut -> interval 1, 6, lalu round(prev * EF)', () => {
  let s = initialState();
  s = sm2Step(s, 4);
  assert.equal(s.intervalDays, 1);
  assert.equal(s.reps, 1);
  s = sm2Step(s, 4);
  assert.equal(s.intervalDays, 6);
  assert.equal(s.reps, 2);
  s = sm2Step(s, 4);
  // EF tetap 2.5 untuk q=4, jadi 6 * 2.5 = 15
  assert.equal(s.intervalDays, 15);
  assert.equal(s.reps, 3);
});

test('sm2: q=4 membiarkan EF tetap; q=3 menurunkan EF 0.14; q=1 menurunkan 0.54', () => {
  approx(sm2Step(initialState(), 4).ease, 2.5);
  approx(sm2Step(initialState(), 3).ease, 2.36);
  approx(sm2Step(initialState(), 1).ease, 1.96);
});

test('sm2: lapse (q<3) mereset reps dan interval ke 1 hari', () => {
  const grown = { ease: 2.5, intervalDays: 15, reps: 3 };
  const after = sm2Step(grown, 2);
  assert.equal(after.reps, 0);
  assert.equal(after.intervalDays, 1);
});

test('sm2: EF tidak pernah turun di bawah 1.3', () => {
  let s = { ease: 1.3, intervalDays: 1, reps: 0 };
  for (let i = 0; i < 5; i++) s = sm2Step(s, 0);
  approx(s.ease, 1.3);
});

test('qualityFor: pemetaan verdict dan penalti hint', () => {
  assert.equal(qualityFor('correct'), 4);
  assert.equal(qualityFor('correct', 1), 3);
  assert.equal(qualityFor('close'), 3);
  assert.equal(qualityFor('wrong'), 1);
  assert.equal(qualityFor('skipped'), 0);
});

test('review: dueAt = now + interval hari', () => {
  const now = new Date('2026-12-18T03:00:00Z');
  const r = review(initialState(), 'correct', now);
  assert.equal(r.state.intervalDays, 1);
  assert.equal(r.dueAt, new Date(now.getTime() + DAY_MS).toISOString());
  const lapse = review(initialState(), 'wrong', now);
  assert.equal(lapse.dueAt, new Date(now.getTime() + DAY_MS).toISOString());
});

test('isNew vs isDue: kata baru tidak due; kata lama tanpa jadwal due', () => {
  const now = new Date('2026-12-18T03:00:00Z');
  assert.equal(isNew(stat()), true);
  assert.equal(isDue(stat(), now), false);
  const legacy = stat({ seen: 3, correct: 1 });
  assert.equal(isNew(legacy), false);
  assert.equal(isDue(legacy, now), true);
});

test('isDue: dueAt di masa depan belum due, lewat atau sama dengan now sudah due', () => {
  const now = new Date('2026-12-18T03:00:00Z');
  assert.equal(isDue(stat({ seen: 1, dueAt: '2026-12-19T03:00:00Z' }), now), false);
  assert.equal(isDue(stat({ seen: 1, dueAt: '2026-12-17T03:00:00Z' }), now), true);
  assert.equal(isDue(stat({ seen: 1, dueAt: '2026-12-18T03:00:00Z' }), now), true);
});

test('isDue: dueAt tidak valid dianggap due (tidak menyembunyikan kata)', () => {
  assert.equal(isDue(stat({ seen: 1, dueAt: 'bukan-tanggal' }), new Date()), true);
});

test('dueStats: hanya yang due, paling terlambat di depan, null dulu', () => {
  const now = new Date('2026-12-18T03:00:00Z');
  const a = stat({ cardKey: 'a', seen: 1, dueAt: '2026-12-16T00:00:00Z' });
  const b = stat({ cardKey: 'b', seen: 1, dueAt: '2026-12-17T00:00:00Z' });
  const c = stat({ cardKey: 'c', seen: 1, dueAt: '2026-12-30T00:00:00Z' });
  const legacy = stat({ cardKey: 'legacy', seen: 2, dueAt: null });
  const fresh = stat({ cardKey: 'fresh' });
  assert.deepEqual(
    dueStats([b, c, a, legacy, fresh], now).map((s) => s.cardKey),
    ['legacy', 'a', 'b'],
  );
});
