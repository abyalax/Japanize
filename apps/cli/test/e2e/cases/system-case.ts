import assert from 'node:assert/strict';
import { FIXTURE_WORDS } from '..';
import type { Case } from '.';

export function systemCases(): Case[] {
  return [
    {
      path: 'clear',
      build: () => ({ run: '/clear' }),
      expect: { view: 'dashboard', screen: 'dashboard' },
    },
    {
      path: 'exit',
      build: () => ({ run: '/exit' }),
      expect: { empty: true, check: (s) => assert.equal(s.exit, true, '/exit harus menandai exit: true') },
    },
    {
      path: 'help',
      build: () => ({ run: '/help' }),
      expect: { view: 'help', screen: 'help', check: (s) => assert.ok(s.view?.commands.length > 50) },
    },
    { path: 'version', build: () => ({ run: '/version' }), expect: { log: /^japanize v\d+\.\d+\.\d+/ } },
    {
      path: 'dashboard',
      build: () => ({ run: 'dashboard' }),
      expect: {
        view: 'dashboard',
        screen: 'dashboard',
        check: (s) => {
          assert.equal(s.view?.cardCount, FIXTURE_WORDS);
          assert.equal(s.view?.lessonCount, 2);
          assert.equal(s.view?.deckError, null);
        },
      },
    },
  ];
}
