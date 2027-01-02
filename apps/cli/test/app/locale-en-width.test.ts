/** P6: dengan bahasa Inggris, baris tabel /words tetap muat di terminal 40 kolom (tidak melewati tepi). */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { terminalWidth } from '../../src/shared/lib/terminalText.js';
import { boot } from '../support/app-boot.js';

test('locale en: baris tabel /words tetap muat di terminal 40 kolom', async () => {
  const t = await boot(undefined, undefined, 40);
  try {
    await t.command('locale en');
    await t.command('words 1');
    const rows = t.stdout.text.split('\n').filter((line) => /^\s+1\s+\d+\s/.test(line));
    assert.ok(rows.length > 0, 'word rows should be visible');
    assert.ok(
      rows.every((line) => terminalWidth(line) <= 40),
      'word rows should not wrap past the terminal edge in English',
    );
  } finally {
    t.cleanup();
  }
});
