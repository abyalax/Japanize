/** Route behaviour that the shell guarantees, independent of any single screen. */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { Text } from 'ink';
import type { AppProps } from '../src/app/App.js';
import { SHELL_META } from '../src/router/types.js';
import { initContext } from '../src/shared/lib/db.js';
import { mountApp, SAMPLE } from './support/ink-harness.js';

const ESC = '\u001b';
const ALT_LEFT = '\u001b[1;3D';

async function boot(props: Partial<Omit<AppProps, 'app'>> = {}) {
  const home = mkdtempSync(join(tmpdir(), 'japanize-routing-'));
  process.env.JAPANIZE_HOME = home;
  const app = initContext(SAMPLE);
  const mounted = mountApp(app, { props });
  await mounted.instance.waitUntilRenderFlush();
  const cleanup = () => {
    mounted.instance.unmount();
    app.db.close();
    rmSync(home, { recursive: true, force: true });
  };
  return { ...mounted, cleanup };
}

test('a quiz route without a known session redirects to the dashboard', async () => {
  const t = await boot({ initialEntry: '/quiz?session=99' });
  try {
    assert.match(t.stdout.text, /╰─❯/);
  } finally {
    t.cleanup();
  }
});

test('a crashing screen keeps the shell, and Esc returns to the dashboard', async () => {
  const Boom = (): never => {
    throw new Error('boom');
  };
  const t = await boot({ routes: { stats: { meta: SHELL_META, Component: Boom } } });
  try {
    await t.command('stats');
    assert.match(t.stdout.text, /Error: boom/);
    assert.match(t.stdout.text, /和習/);
    await t.press(ESC);
    assert.doesNotMatch(t.stdout.text, /Error: boom/);
    assert.match(t.stdout.text, /╰─❯/);
  } finally {
    t.cleanup();
  }
});

test('Alt+← does not reopen a build session that was left', async () => {
  let mounts = 0;
  const Probe = () => {
    mounts += 1;
    return <Text>probe-build</Text>;
  };
  const t = await boot({ routes: { build: { meta: SHELL_META, Component: Probe } } });
  try {
    await t.command('stats');
    await t.command('build');
    assert.match(t.stdout.text, /probe-build/);
    await t.press(ALT_LEFT);
    assert.doesNotMatch(t.stdout.text, /probe-build/);
    const rendered = mounts;
    await t.press('\u001b[1;3C'); // Alt+→ back towards the session
    assert.doesNotMatch(t.stdout.text, /probe-build/);
    assert.equal(mounts, rendered);
  } finally {
    t.cleanup();
  }
});
