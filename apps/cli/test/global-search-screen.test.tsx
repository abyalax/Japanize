import assert from 'node:assert/strict';
import { test } from 'node:test';

// Audio and welcome screen are disabled for tests, same as app.test.tsx.
process.env.JAPANIZE_AUDIO = 'off';
process.env.JAPANIZE_WELCOME = 'off';

import { bootTestApp, sleep } from './support/ink-harness.js';

test('Ctrl+F opens global search from the dashboard and lists matches live', async () => {
  const t = await bootTestApp({ columns: 100 });
  try {
    await t.press('\u0006'); // Ctrl+F
    await sleep(100);
    assert.match(t.stdout.text, /Arah JP -> ID/);

    await t.press('ね');
    await sleep(100);
    assert.match(t.stdout.text, /hasil/);
  } finally {
    t.cleanup();
  }
});

test('Tab switches global search direction and Esc returns to dashboard', async () => {
  const t = await bootTestApp({ columns: 100 });
  try {
    await t.press('\u0006');
    await sleep(100);
    await t.press('\t');
    await sleep(100);
    assert.match(t.stdout.text, /Arah ID -> JP/);

    await t.press('\u001b');
    await sleep(150);
    assert.doesNotMatch(t.stdout.text, /hasil/);
  } finally {
    t.cleanup();
  }
});

test('global search list scrolls with PageDown and shows the position', async () => {
  const t = await bootTestApp({ columns: 100 });
  try {
    await t.press('\u0006');
    await sleep(100);
    assert.match(t.stdout.text, /dari 40/);
    await t.press('\u001b[6~'); // PageDown: jumps one full window and must scroll
    await sleep(100);
    const m = t.stdout.text.match(/(\d+)-(\d+) dari 40/);
    assert.ok(m, 'position counter visible');
    assert.ok(Number(m[1]) > 1, `window should scroll, got ${m[1]}-${m[2]}`);
  } finally {
    t.cleanup();
  }
});
