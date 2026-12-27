/** Shell layout: header, palette, screen, footer; scrolling and the quiz palette. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bootSampleApp, sleep } from './support/ink-harness.js';

const ESC = '\u001b';
const UP = '\u001b[A';
const DOWN = '\u001b[B';

const rowOf = (text: string, pattern: RegExp) => text.split('\n').findIndex((line) => pattern.test(line));

test('dashboard order is header, palette, screen, footer', async () => {
  const t = await bootSampleApp('japanize-shell-');
  try {
    await t.press(ESC);
    const text = t.stdout.text;
    const rows = [/v0\.1\.0/, /╰─❯/, /Deck termuat/, /ready/].map((pattern) => rowOf(text, pattern));
    assert.ok(
      rows.every((row) => row >= 0),
      text,
    );
    assert.deepEqual(
      rows,
      [...rows].sort((a, b) => a - b),
    );
  } finally {
    t.cleanup();
  }
});

test('other screens use a one-line header; ↑↓ scroll the viewport and "/" returns to the palette', async () => {
  const t = await bootSampleApp('japanize-shell-');
  try {
    await t.command('help');
    await sleep(100);
    assert.match(t.stdout.text.split('\n')[0], /和習 japanize\s+N5 · \d\d:\d\d/);
    assert.match(t.stdout.text, /Esc atau \/clear untuk kembali/); // submit scrolls to the bottom
    assert.doesNotMatch(t.stdout.text, /╰─❯/);
    const bottom = t.stdout.text;
    await t.press(UP);
    assert.notEqual(t.stdout.text, bottom);
    await t.press(DOWN);
    assert.match(t.stdout.text, /Esc atau \/clear untuk kembali/);
    await t.press('/');
    assert.match(t.stdout.text, /╰─❯/);
  } finally {
    t.cleanup();
  }
});

test('a quiz uses the shell palette, keeps the typed answer, and reports "quiz active"', async () => {
  const t = await bootSampleApp('japanize-shell-');
  try {
    await t.command('quiz -n 2 --no-shuffle');
    assert.match(t.stdout.text, /quiz active/);
    await t.press('wata');
    await t.press('/');
    assert.match(t.stdout.text, /Esc untuk batal/);
    await t.press(ESC);
    assert.match(t.stdout.text, /❯ wata(?!\/)/);
    await t.command('stop');
    assert.match(t.stdout.text, /Quiz dihentikan/);
    assert.match(t.stdout.text, /ready/);
  } finally {
    t.cleanup();
  }
});
