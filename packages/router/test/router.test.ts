import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMemoryRouter } from 'react-router';
import { buildRoutes, createNavigator, decodeParams, learnGuard, ROUTE_IDS, type RouteViews } from '../src';

const Stub = () => null;
const tick = () => new Promise((r) => setImmediate(r));

function setup() {
  const views = Object.fromEntries(ROUTE_IDS.map((id) => [id, Stub])) as unknown as RouteViews;
  const router = createMemoryRouter(buildRoutes({ views, Layout: Stub, ErrorView: Stub }));
  return { router, nav: createNavigator(router) };
}

test('leaving a session replaces its entry, and the same path replaces', () => {
  const { nav } = setup();
  nav.go('words', { lesson: 2 });
  nav.go('quiz', { session: 1 });
  nav.go('dashboard');
  nav.back();
  assert.equal(nav.current(), 'words');
  nav.go('words', { lesson: 3 });
  nav.back();
  assert.equal(nav.current(), 'dashboard');
  nav.back();
  assert.equal(nav.current(), 'dashboard');
});

test('params round-trip through the URL', () => {
  const { router, nav } = setup();
  nav.go('words', { lesson: 4 });
  assert.equal(router.state.location.search, '?lesson=4');
  assert.deepEqual(decodeParams('words', router.state.location.search), { lesson: 4 });
  assert.equal(decodeParams('quiz', ''), undefined);
  assert.equal(decodeParams('quiz', '?session=abc'), undefined);
  assert.equal(decodeParams('build', '?count=3'), undefined);
});

test('a session left with back cannot be reopened with forward', async () => {
  const { nav } = setup();
  nav.go('quiz', { session: 1 });
  nav.back();
  nav.forward();
  await tick();
  assert.equal(nav.current(), 'dashboard');
});

test('learnGuard settles linked and stray sessions', () => {
  const port = (linked: boolean) => {
    const state = { settled: 0 };
    return { state, isLinked: () => linked, isRunning: () => true, settle: () => void state.settled++ };
  };
  const a = port(true);
  assert.equal(learnGuard('build', 'dashboard', a), 'learn');
  const b = port(true);
  assert.equal(learnGuard('build', 'stats', b), null);
  const c = port(false);
  assert.equal(learnGuard('stats', 'learn', c), null);
  assert.deepEqual([a.state.settled, b.state.settled, c.state.settled], [1, 1, 1]);
});
