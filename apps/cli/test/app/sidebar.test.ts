import { boot } from '../support/app-boot.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';

test('sidebar: Ctrl+Up menampilkan dan menyembunyikan sidebar tanpa mengetik ke command input', async () => {
  const t = await boot();
  try {
    await t.press('\u001b');
    assert.match(t.stdout.text, /Ctrl\+↑ show/);
    await t.press('\u001b[1;5A');
    assert.match(t.stdout.text, /Ctrl\+↑ hide/);
    assert.doesNotMatch(t.stdout.text, /Perintah tidak dikenal: n/);
    await t.press('\u001b[1;5A');
    assert.match(t.stdout.text, /Ctrl\+↑ show/);
  } finally {
    t.cleanup();
  }
});

test('sidebar: Enter navigates only while the sidebar is focused', async () => {
  const t = await boot();
  try {
    await t.press('\u001b');
    await t.press('\u001b[1;5A'); // tampilkan dan fokuskan sidebar
    await t.command('kalimat 1 2');
    assert.match(t.stdout.text, /Pola kalimat 1\/2/);
    await t.press('\r');
    assert.match(t.stdout.text, /Jawabanmu: \(kosong\)|Dilewati\./);
  } finally {
    t.cleanup();
  }
});

test('sidebar: releases keyboard focus after selecting a page', async () => {
  const t = await boot();
  try {
    await t.press('\u001b');
    await t.press('\u001b[1;5A'); // Ctrl+Up shows and focuses the sidebar
    await t.press('\u001b[B'); // Vocabulary
    await t.press('\r');
    assert.match(t.stdout.text, /Vocabulary|Kosakata|Daftar kata/);
    await t.press('\r'); // Must remain on Vocabulary after the sidebar releases focus
    assert.match(t.stdout.text, /Vocabulary|Kosakata|Daftar kata/);
  } finally {
    t.cleanup();
  }
});
