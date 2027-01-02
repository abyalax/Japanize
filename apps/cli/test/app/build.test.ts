import { boot } from '../support/app-boot.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';

test('/build: subperintah bersarang hanya tampil di layar build; tombol palette tidak bocor ke sesi', async () => {
  const t = await boot();
  try {
    await t.command('build n-wa-n-desu 2');
    assert.match(t.stdout.text, /Susun kalimat 1\/2/);

    await t.press('/');
    await t.press('build ');
    assert.match(t.stdout.text, /\/build hint/);
    await t.press('\u001b');

    // mengetik "skip" di palette tidak boleh melewati kalimat (huruf s ditangani palette)
    await t.press('/');
    await t.press('skip');
    await t.press('\u001b');
    assert.match(t.stdout.text, /Susun kalimat 1\/2/);

    await t.command('build hint');
    assert.match(t.stdout.text, /Petunjuk ditampilkan/);
  } finally {
    t.cleanup();
  }
});

test('/build hint di luar layar build ditolak dengan pesan jelas', async () => {
  const t = await boot();
  try {
    await t.command('build hint');
    assert.match(t.stdout.text, /hanya bisa digunakan saat sesi \/build sedang berjalan/);
  } finally {
    t.cleanup();
  }
});
