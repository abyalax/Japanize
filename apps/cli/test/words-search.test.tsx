/**
 * Test for words search input focus tracking
 * Verifies that pressing "/" in the search input does not trigger the command palette
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { bootTestApp, sleep } from './support/ink-harness.js';

async function boot(columns = 100) {
  return bootTestApp({ columns, removeHomeOnCleanup: false });
}

test('words search: "/" di dalam input pencarian tidak membuka command palette', async () => {
  const t = await boot();
  try {
    await t.command('words 1');
    // Check that we're on the words screen by looking for word list
    assert.match(t.stdout.text, /1\s+1\s+わたし/);

    // Buka search dengan Ctrl+F
    await t.press('\u0006'); // Ctrl+F
    await sleep(100);
    assert.match(t.stdout.text, /Cari:/);

    // Tekan "/" - seharusnya masuk ke input pencarian, bukan membuka command palette
    await t.press('/');
    await sleep(100);

    // Verifikasi bahwa command palette TIDAK terbuka
    assert.doesNotMatch(t.stdout.text, /Esc untuk batal.*Tab untuk autocomplete/);
    assert.doesNotMatch(t.stdout.text, /japanize\s+→/);

    // Verifikasi bahwa "/" masuk ke input pencarian
    assert.match(t.stdout.text, /Cari:\s*\//);

    // Tekan karakter lain untuk memastikan input tetap fokus
    await t.press('t');
    await t.press('e');
    await t.press('s');
    await t.press('t');
    await sleep(100);
    assert.match(t.stdout.text, /Cari:\s*\/test/);

    // Tutup search dengan Enter
    await t.press('\r');
    await sleep(100);
    assert.doesNotMatch(t.stdout.text, /Cari:/);
  } finally {
    t.cleanup();
  }
});

test('words search: "/" membuka command palette saat search TIDAK terbuka', async () => {
  const t = await boot();
  try {
    await t.command('words 1');
    // Check that we're on the words screen by looking for word list
    assert.match(t.stdout.text, /1\s+1\s+わたし/);

    // Tekan "/" saat search TIDAK terbuka - seharusnya membuka command palette
    await t.press('/');
    await sleep(100);

    // Verifikasi bahwa command palette terbuka
    assert.match(t.stdout.text, /Esc untuk batal.*Tab untuk autocomplete/);

    // Tutup palette dengan Esc
    await t.press('\u001b');
    await sleep(100);
    assert.doesNotMatch(t.stdout.text, /Esc untuk batal/);
  } finally {
    t.cleanup();
  }
});
