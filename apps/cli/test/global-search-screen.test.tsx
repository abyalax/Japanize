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
    assert.match(t.stdout.text, /Mode Auto/);

    await t.press('ね');
    await sleep(100);
    assert.match(t.stdout.text, /Cari global \(Auto\):.*ね/);
    assert.match(t.stdout.text, /hasil/);
  } finally {
    t.cleanup();
  }
});

test('Tab cycles global search mode and Esc returns to dashboard', async () => {
  const t = await bootTestApp({ columns: 100 });
  try {
    await t.press('\u0006');
    await sleep(100);
    await t.press('\t');
    await sleep(100);
    assert.match(t.stdout.text, /Mode JP -> ID/);
    await t.press('\t');
    await sleep(100);
    assert.match(t.stdout.text, /Mode ID -> JP/);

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

test('global search finds "anda" typed in Latin letters without switching mode', async () => {
  const t = await bootTestApp({ columns: 100 });
  try {
    await t.press('\u0006');
    await sleep(100);
    for (const ch of 'anda') await t.press(ch);
    await sleep(150);
    assert.match(t.stdout.text, /あなた/);
  } finally {
    t.cleanup();
  }
});

test('global search list scrolls with Up/Down arrow keys past the first window', async () => {
  const t = await bootTestApp({ columns: 100 });
  try {
    await t.press('\u0006');
    await sleep(100);
    for (let i = 0; i < 30; i++) await t.press('\u001b[B');
    await sleep(150);
    const m = t.stdout.text.match(/(\d+)-(\d+) dari 40/);
    assert.ok(m, 'position counter visible');
    assert.ok(Number(m[1]) > 1, `window should scroll with arrows, got ${m[1]}-${m[2]}`);
    assert.match(t.stdout.text, /› /);
    await t.press('\u001b[A');
    await sleep(100);
    assert.match(t.stdout.text, /Cari global/);
  } finally {
    t.cleanup();
  }
});
