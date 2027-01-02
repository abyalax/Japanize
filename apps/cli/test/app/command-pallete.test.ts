import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boot } from '../support/app-boot.js';

test('dashboard: Esc menghapus teks palette beserta sarannya', async () => {
  const t = await boot();
  try {
    await t.press('/');
    await t.press('pat');
    assert.match(t.stdout.text, /› \/patterns/);
    await t.press('\u001b');
    assert.doesNotMatch(t.stdout.text, /› \/patterns/);
    assert.match(t.stdout.text, /Esc untuk batal/);
  } finally {
    t.cleanup();
  }
});

test('command palette: tetap aktif setelah kembali ke Dashboard', async () => {
  const t = await boot();
  try {
    await t.press('/');
    await t.press('words');
    await t.press('\r'); // buka Vocabulary melalui command
    assert.match(t.stdout.text, /Kosakata|Vocabulary|kata/);
    await t.press('\u001b'); // kembali ke Dashboard
    await t.press('/');
    assert.match(t.stdout.text, /japanize/);
    await t.press('stats');
    assert.match(t.stdout.text, /\/stats/);
  } finally {
    t.cleanup();
  }
});

test('mode: Esc pertama di palette hanya menutupnya, Esc berikutnya kembali ke dashboard', async () => {
  const t = await boot();
  try {
    await t.command('patterns');
    assert.match(t.stdout.text, /Esc untuk kembali ke dashboard/);
    await t.press('/');
    await t.press('\u001b');
    assert.match(t.stdout.text, /Esc untuk kembali ke dashboard/);
    await t.press('\u001b');
    assert.doesNotMatch(t.stdout.text, /Esc untuk kembali ke dashboard/);
    assert.match(t.stdout.text, /japanize\s+v0\.1\.0/);
  } finally {
    t.cleanup();
  }
});
