/** Alur interaktif /stats (P7.6): tab, Enter meluncurkan latihan, Esc, lebar sempit, dan strip di Home. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getSettingValue } from '@japanize/database';
import { terminalWidth } from '../src/shared/lib/terminalText';
import { bootTestApp } from './support/ink-harness';

const TAB = '\t';
const ESC = '\u001b';

/** Teks frame terakhir saja (stdout palsu menyimpan frame terbaru). */
const screen = (t: Awaited<ReturnType<typeof bootTestApp>>) => t.stdout.text;

test('/stats: tab berpindah, Kanji "Coming soon", g tersimpan, Enter deck meluncurkan quiz', async () => {
  const t = await bootTestApp();
  try {
    assert.match(screen(t), /Today 0 answers/);
    await t.command('stats');
    assert.match(screen(t), /Total Cards/);
    assert.match(screen(t), /No study activity yet/);

    await t.press('g');
    assert.equal(getSettingValue(t.app.db, 'dashboard.granularity'), 'weekly');

    await t.press(TAB);
    assert.match(screen(t), /Coming soon/);
    await t.press(TAB);
    assert.match(screen(t), /Progress per deck/);

    await t.pressEnter();
    assert.match(screen(t), /Soal 1\//);
  } finally {
    t.cleanup();
  }
});

test('/stats review lalu Esc kembali ke Home; /set name tampil di header', async () => {
  const t = await bootTestApp();
  try {
    await t.command('set handle @abyafunc');
    await t.command('set name Abya');
    await t.command('stats');
    assert.match(screen(t), /@abyafunc/);
    assert.match(screen(t), /Abya/);

    await t.command('stats review');
    assert.match(screen(t), /Forecast, next 7 days/);
    await t.press(ESC);
    assert.match(screen(t), /Stats \(\/stats\)/);
  } finally {
    t.cleanup();
  }
});

test('/stats di 60 kolom memakai layout ringkas tanpa baris yang melewati tepi', async () => {
  const t = await bootTestApp({ columns: 60 });
  try {
    await t.command('quiz -n 1 -m type --no-shuffle');
    await t.press('zzz');
    await t.pressEnter();
    await t.press(ESC);
    await t.command('stats');
    assert.match(screen(t), /Last 12 weeks/);
    assert.doesNotMatch(screen(t), /Less □/);
    assert.ok(
      screen(t)
        .split('\n')
        .every((row) => terminalWidth(row) <= 60),
    );
  } finally {
    t.cleanup();
  }
});
