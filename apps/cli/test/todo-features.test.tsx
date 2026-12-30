import assert from 'node:assert/strict';
import { test } from 'node:test';
import { currentCursorAnchor } from '../src/shared/lib/cursorAnchor.js';
import { bootTestApp } from './support/ink-harness.js';

const UP = '\u001b[A';

test('arrow atas mengambil riwayat perintah', async () => {
  const t = await bootTestApp({ columns: 100 });
  try {
    await t.command('words 1');
    await t.press('/');
    await t.press(UP);
    assert.match(t.stdout.text, /╰─❯ words 1/);
  } finally {
    t.cleanup();
  }
});

test('search words dan global memarkir kursor IME di input', async () => {
  const t = await bootTestApp({ columns: 100 });
  try {
    await t.command('words 1');
    await t.press('\u0006');
    assert.ok(currentCursorAnchor(), 'words search');
    await t.press('\r');
    await t.press('\u001b');
    await t.press('\u0006');
    assert.match(t.stdout.text, /Cari global/);
    assert.ok(currentCursorAnchor(), 'global search');
  } finally {
    t.cleanup();
  }
});

test('k di layar learn membuka tabel kana', async () => {
  const t = await bootTestApp({ columns: 100 });
  try {
    await t.command('path');
    await t.press('k');
    assert.match(t.stdout.text, /Kana Chart/);
  } finally {
    t.cleanup();
  }
});
