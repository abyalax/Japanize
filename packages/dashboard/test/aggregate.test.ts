import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildForecast, computeStreaks, fastRecallRate, formatDuration, isoWithOffset } from '../src';

const NOW = new Date('2026-12-17T13:41:00Z');

test('streak: dihitung mundur dari hari ini atau kemarin, putus setelah bolong', () => {
  const dates = ['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-15', '2026-12-16'];
  assert.deepEqual(computeStreaks(dates, '2026-12-17'), { current: 2, longest: 3 });
  assert.deepEqual(computeStreaks(dates, '2026-12-18'), { current: 0, longest: 3 });
  assert.deepEqual(computeStreaks([], '2026-12-17'), { current: 0, longest: 0 });
});

test('fast recall: hanya benar, tanpa hint, dalam ambang; tanpa sampel = undefined', () => {
  const samples = [
    { seconds: 2, correct: true, hints: 0 },
    { seconds: 2, correct: true, hints: 1 },
    { seconds: 9, correct: true, hints: 0 },
    { seconds: 1, correct: false, hints: 0 },
  ];
  assert.equal(fastRecallRate(samples, 3), 25);
  assert.equal(fastRecallRate([], 3), undefined);
});

test('forecast mengisi hari kosong dengan 0; format durasi dan waktu', () => {
  const forecast = buildForecast([{ date: '2026-12-18', count: 4 }], NOW, 3, -420);
  assert.deepEqual(
    forecast.map((f) => f.count),
    [0, 4, 0],
  );
  assert.equal(formatDuration(45), '45s');
  assert.equal(formatDuration(2520), '42m');
  assert.equal(isoWithOffset(NOW, -420), '2026-12-17T20:41:00+07:00');
});
