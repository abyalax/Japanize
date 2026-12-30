import assert from 'node:assert/strict';
import { PATTERN_COUNT } from '..';
import type { Case, JsonObject, StepResult } from '.';

export const outsideBuild = (sub: string): Case => ({
  path: `build ${sub}`,
  build: () => ({ run: `/build ${sub}` }),
  expect: { ok: false, error: 'usage', check: (s) => assert.match(s.error?.message ?? '', /sesi \/build sedang berjalan/) },
});

/** Every item of the finished session is graded correct, and there are exactly `count` of them. */
function expectCorrectItems(step: StepResult, count: number): void {
  const items = step.session?.items as Record<string, unknown>[];
  assert.equal(items.length, count);
  for (const item of items) assert.equal((item.grade as Record<string, string>)?.verdict, 'correct');
}

export function grammarCases(): Case[] {
  return [
    {
      path: 'build',
      build: () => ({ run: '/build n-wa-n-desu 2 --auto correct' }),
      expect: {
        session: 'build',
        status: 'finished',
        screen: 'build',
        check: (s) => expectCorrectItems(s, 2),
      },
    },
    outsideBuild('hint'),
    outsideBuild('skip'),
    outsideBuild('undo'),
    outsideBuild('clear'),
    {
      path: 'translate',
      build: () => ({ run: '/translate id-ja 2 --auto correct' }),
      expect: {
        session: 'translate',
        status: 'finished',
        check: (s) => expectCorrectItems(s, 2),
      },
    },
    {
      path: 'gstats',
      build: () => ({ setup: ['/build n-wa-n-desu 2 --auto wrong'], run: '/gstats' }),
      expect: {
        view: 'gstats',
        screen: 'gstats',
        check: (s) => {
          assert.equal((s.view as unknown as { patterns: unknown[] }).patterns.length, PATTERN_COUNT);
          assert.equal(
            (s.view as unknown as { mistakes: { total: number } }).mistakes.total,
            2,
            '/gstats harus mencatat 2 kesalahan setelah /build yang salah',
          );
          assert.equal((s.view as unknown as { recent: unknown[] }).recent.length, 2);
          const row = (
            s.view as unknown as { patterns: { patternId: string; seen: number; correct: number; accuracy: number }[] }
          ).patterns.find((p) => p.patternId === 'n-wa-n-desu');
          assert.deepEqual([row?.seen, row?.correct, row?.accuracy], [2, 0, 0]);
        },
      },
    },
    {
      path: 'patterns',
      build: () => ({ run: '/patterns' }),
      expect: { view: 'patterns', screen: 'patterns', check: (s) => assert.equal(s.view?.count, PATTERN_COUNT) },
    },
    {
      path: 'kalimat',
      build: () => ({ run: '/kalimat 3 2' }),
      expect: {
        view: 'pola',
        check: (s) => {
          const exercises = s.view?.exercises as JsonObject[];
          assert.equal(exercises.length, 2);
          for (const ex of exercises) assert.equal(ex.pola, 3);
        },
      },
    },
  ];
}
