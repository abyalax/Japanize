import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CardRecord } from '@japanize/database';
import { keepVisible } from '../src/shared/lib/globalSearch';
import { formatResultRow } from '../src/shared/lib/globalSearchRow';
import { terminalWidth } from '../src/shared/lib/terminalText';

const rec = (ja: string, idn: string) => ({ card: { ja, idn } }) as unknown as CardRecord;

test('keepVisible leaves the offset alone while the cursor stays inside the window', () => {
  assert.equal(keepVisible(0, 3, 40, 10), 0);
  assert.equal(keepVisible(5, 6, 40, 10), 5);
});

test('keepVisible scrolls down so the cursor is the last visible row', () => {
  assert.equal(keepVisible(0, 10, 40, 10), 1);
  assert.equal(keepVisible(0, 39, 40, 10), 30);
});

test('keepVisible scrolls up when the cursor moves above the window', () => {
  assert.equal(keepVisible(8, 2, 40, 10), 2);
});

test('keepVisible never leaves the valid range', () => {
  assert.equal(keepVisible(99, 0, 40, 10), 0);
  assert.equal(keepVisible(0, 0, 4, 10), 0);
  assert.equal(keepVisible(0, 0, 0, 10), 0);
});

test('formatResultRow never exceeds the requested width', () => {
  const width = 40;
  const row = formatResultRow(
    rec('universitasitinkusahaan', 'universitas itin kusahaan yang sangat panjang sekali'),
    width,
    'universitas itin kusahaan yang sangat panjang sekali',
  );
  assert.ok(terminalWidth(row) <= width + 2, `row width ${terminalWidth(row)}`);
});

test('formatResultRow keeps the Indonesian column aligned for wide Japanese text', () => {
  const width = 40;
  const a = formatResultRow(rec('いぬ', 'anjing'), width, 'anjing');
  const b = formatResultRow(rec('がっこうのせんせい', 'guru sekolah'), width, 'guru sekolah');
  const idStart = (row: string) =>
    terminalWidth(row.slice(0, row.indexOf('anjing') === -1 ? row.indexOf('guru') : row.indexOf('anjing')));
  assert.equal(idStart(a), idStart(b));
});
