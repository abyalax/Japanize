import type { Case } from '.';

export function onboardingCases(): Case[] {
  return [
    { path: 'learn', build: () => ({ run: '/learn' }), expect: { view: 'learn', screen: 'learn' } },
    { path: 'path', build: () => ({ run: '/path' }), expect: { view: 'path', screen: 'learn' } },
    { path: 'welcome', build: () => ({ run: '/welcome' }), expect: { view: 'welcome', screen: 'learn' } },
    { path: 'level', build: () => ({ run: '/level N5' }), expect: { view: 'level', screen: 'learn', log: /Level awal: N5/ } },
  ];
}
