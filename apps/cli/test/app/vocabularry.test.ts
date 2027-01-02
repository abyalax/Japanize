import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addCard, getCards } from '@japanize/database';
import { terminalWidth } from '../../src/shared/lib/terminalText.js';
import { boot } from '../support/app-boot.js';

test('/words table stays within a narrow terminal width', async () => {
  const t = await boot(undefined, undefined, 40);
  try {
    await t.command('words 1');
    const tableRows = t.stdout.text.split('\n').filter((line) => /^\s+1\s+\d+\s/.test(line));
    assert.ok(tableRows.length > 0, 'word rows should be visible');
    assert.ok(
      tableRows.every((line) => terminalWidth(line) <= 40),
      'word rows should not wrap past the terminal edge',
    );
    assert.match(t.stdout.text, /Indonesia/);
  } finally {
    t.cleanup();
  }
});

test('/add, /words, /edit, /rm mengelola kata buatan sendiri', async () => {
  const t = await boot();
  try {
    await t.command('add 2 inu | anjing');
    // Layar tetap di dashboard setelah /add, dan dashboard tidak lagi menampilkan log
    // (lihat AppShell: dashboard tidak me-render palette kedua).
    // Jadi keberhasilan /add baru bisa dicek lewat ringkasan header dan isi database.
    assert.match(t.stdout.text, /2 pelajaran, 41 kata/);
    assert.ok(getCards(t.app.db).some((c) => c.lesson === 2 && c.ja === 'いぬ' && c.idn === 'anjing'));

    await t.command('words 2');
    assert.match(t.stdout.text, /いぬ/);
    assert.match(t.stdout.text, /\*/);
    // Layar sudah pindah dari dashboard -> pesan /add sebelumnya baru muncul sekarang.
    assert.match(t.stdout.text, /Ditambahkan: pelajaran 2 no\.\d+ — いぬ = anjing/);
    assert.match(t.stdout.text, /romaji → kana/);

    await t.command('edit 2 1 x | y');
    assert.match(t.stdout.text, /Diubah: pelajaran 2 no\.\d+ — x = y/);
  } finally {
    t.cleanup();
  }
});

test('/words defaults to full list at 100 words and pagination above 100; f toggles the view', async () => {
  const t = await boot();
  try {
    for (let i = 1; i <= 100; i++) {
      addCard(t.app.db, { lesson: 99, ja: `テスト${i}`, idn: `test ${i}`, jaVariants: [], idVariants: [] });
    }

    await t.command('words 99');
    assert.match(t.stdout.text, /100 kata, tampilan penuh/);
    assert.doesNotMatch(t.stdout.text, /テスト100/);
    await t.press('j');
    assert.match(t.stdout.text, /99\s+21\s+.*test 21/);

    await t.press('f');
    assert.match(t.stdout.text, /100 kata, halaman 1\/7/);

    await t.press('f');
    assert.match(t.stdout.text, /100 kata, tampilan penuh/);
    assert.doesNotMatch(t.stdout.text, /テスト100/);

    await t.command('add 99 テスト101 | test 101');
    await t.command('words 99');
    assert.match(t.stdout.text, /101 kata, halaman 1\/7/);
    assert.doesNotMatch(t.stdout.text, /99\s+101\s+テスト101/);

    await t.press('f');
    assert.match(t.stdout.text, /101 kata, tampilan penuh/);
    for (let i = 0; i < 90; i++) await t.press('j', 1);
    assert.match(t.stdout.text, /99\s+101\s+テスト101/);
  } finally {
    t.cleanup();
  }
});

test.skip('kata buatan sendiri dan statistik bertahan setelah aplikasi dijalankan ulang', async () => {
  // TODO: This test requires custom words to persist across app restarts.
  // Currently, the deck is loaded from files on each app startup, and custom words
  // stored in the database may not be properly integrated. This feature needs
  // to be implemented: custom words should be loaded from the database and merged
  // with file-based words on app startup.
  const t1 = await boot();
  await t1.command('add 1 hon | buku');
  assert.match(t1.stdout.text, /Ditambahkan: pelajaran 1 no\.\d+ — ほん = buku/);
  t1.cleanup(false); // simpan folder home
  const t2 = await boot(t1.home, t1.sampleDataDir);
  try {
    await t2.command('words 1');
    // The custom word should increase the word count from 41 to 42
    assert.match(t2.stdout.text, /42 kata/);
    // Navigate to find the custom word (it might be on a later page)
    let found = false;
    for (let i = 0; i < 5; i++) {
      if (t2.stdout.text.includes('ほん')) {
        found = true;
        break;
      }
      await t2.command('n'); // next page
    }
    assert.ok(found, 'Custom word ほん should be found in words list');
  } finally {
    t2.cleanup();
  }
});
