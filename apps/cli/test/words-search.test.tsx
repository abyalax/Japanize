/**
 * Test for words search input focus tracking
 * Verifies that pressing "/" in the search input does not trigger the command palette
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

// Tes tidak boleh memutar suara sungguhan: audio dimatikan lewat env (lihat lib/audio.ts).
process.env.JAPANIZE_AUDIO = 'off';
process.env.JAPANIZE_WELCOME = 'off';

import { initContext } from '../src/lib/db.js';
import { copySampleDataToTemp, FakeStdout, mountApp, sleep } from './support/ink-harness.js';

async function boot(columns = 100) {
  const sampleDataDir = copySampleDataToTemp();
  const app = initContext(sampleDataDir);
  const previousForceColor = process.env.FORCE_COLOR;
  const previousNoColor = process.env.NO_COLOR;

  process.env.FORCE_COLOR = '0';
  delete process.env.NO_COLOR;

  try {
    const { stdout, press, command, instance } = mountApp(app, { stdout: new FakeStdout(columns) });
    const pressEnter = async () => {
      await press('\r', 200);
    };
    const cleanup = () => {
      instance.unmount();
      app.db.close();
    };
    await sleep(100);
    return { app, stdout, press, pressEnter, command, cleanup, sampleDataDir };
  } finally {
    if (previousForceColor === undefined) delete process.env.FORCE_COLOR;
    else process.env.FORCE_COLOR = previousForceColor;
    if (previousNoColor === undefined) delete process.env.NO_COLOR;
    else process.env.NO_COLOR = previousNoColor;
  }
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
