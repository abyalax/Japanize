import assert from 'node:assert/strict';
import type { Case } from '.';
import { WRONG_QUIZ } from './quiz-case';

export function statsCases(): Case[] {
  return [
    {
      path: 'history',
      build: () => ({ setup: [WRONG_QUIZ], run: '/history' }),
      expect: { view: 'history', screen: 'history', check: (s) => assert.equal((s.view?.sessions as unknown[]).length, 1) },
    },
    {
      path: 'reset-stats',
      build: () => ({ setup: [WRONG_QUIZ], run: '/reset-stats', after: ['/stats'] }),
      expect: { log: /dihapus/, check: (_s, after) => assert.equal(after[0].view?.totals.answers, 0) },
    },
    {
      path: 'stats',
      build: () => ({ setup: [WRONG_QUIZ], run: '/stats' }),
      expect: {
        view: 'stats',
        screen: 'stats',
        check: (s) => {
          assert.equal(s.view?.totals.answers, 4);
          assert.equal(s.view?.totals.sessions, 1);
          assert.equal(s.view?.weak.length, 4);
          assert.equal(s.view?.sessions.length, 1);
        },
      },
    },
    ...(['overview', 'kanji', 'vocabulary', 'grammar', 'review', 'history'] as const).map(
      (report): Case => ({
        path: `stats ${report}`,
        build: () => ({ setup: [WRONG_QUIZ], run: `/stats ${report}` }),
        expect: { view: 'stats', screen: 'stats', check: (s) => assert.equal(s.view?.report, report) },
      }),
    ),
    {
      path: 'weak',
      build: () => ({ setup: [WRONG_QUIZ], run: '/weak' }),
      expect: { view: 'weak', screen: 'weak', check: (s) => assert.equal((s.view?.words as unknown[]).length, 4) },
    },
  ];
}
