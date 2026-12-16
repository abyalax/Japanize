import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { GrammarMistake } from '@japanize/shared';
import {
  newPatternStat,
  patternErrorRate,
  recordPatternAttempt,
  summarizeMistakes,
  weakestPatternsFirst,
} from '../src/analytics/index.js';

test('recordPatternAttempt: tidak mengubah objek lama, menghitung seen/correct', () => {
  const s0 = newPatternStat('a');
  const s1 = recordPatternAttempt(s0, true, new Date('2026-12-16T01:00:00Z'));
  const s2 = recordPatternAttempt(s1, false, new Date('2026-12-16T02:00:00Z'));
  assert.deepEqual(s0, { patternId: 'a', seen: 0, correct: 0, lastSeenAt: null });
  assert.deepEqual(s2, { patternId: 'a', seen: 2, correct: 1, lastSeenAt: '2026-12-16T02:00:00.000Z' });
  assert.equal(patternErrorRate(s2), 0.5);
  assert.equal(patternErrorRate(s0), 0);
});

test('weakestPatternsFirst: error rate desc, lalu seen desc, lalu id', () => {
  const stat = (patternId: string, seen: number, correct: number) => ({ patternId, seen, correct, lastSeenAt: null });
  const order = weakestPatternsFirst([stat('c', 4, 4), stat('b', 2, 1), stat('a', 4, 2), stat('d', 0, 0), stat('e', 2, 1)]).map(
    (s) => s.patternId,
  );
  assert.deepEqual(order, ['a', 'b', 'e', 'c', 'd']);
});

test('summarizeMistakes: total, per jenis, per pola (terbanyak dulu)', () => {
  const m = (patternId: string, kind: GrammarMistake['kind'], at: string): GrammarMistake => ({
    patternId,
    exampleId: `${patternId}#1`,
    exercise: 'builder',
    kind,
    givenText: '',
    expectedText: '',
    at,
  });
  const s = summarizeMistakes([
    m('a', 'order', '2026-12-16T01:00:00Z'),
    m('b', 'typo', '2026-12-16T03:00:00Z'),
    m('a', 'pattern', '2026-12-16T02:00:00Z'),
    m('b', 'typo', '2026-12-16T01:30:00Z'),
    m('c', 'order', '2026-12-16T04:00:00Z'),
  ]);
  assert.equal(s.total, 5);
  assert.deepEqual(s.byKind, { order: 2, typo: 2, pattern: 1 });
  assert.deepEqual(
    s.byPattern.map((p) => [p.patternId, p.count]),
    [
      ['b', 2],
      ['a', 2],
      ['c', 1],
    ],
  );
  assert.deepEqual(s.byPattern[1].kinds, { order: 1, pattern: 1 });
  assert.equal(s.byPattern[0].lastAt, '2026-12-16T03:00:00Z');
  assert.deepEqual(summarizeMistakes([]), { total: 0, byKind: {}, byPattern: [] });
});
