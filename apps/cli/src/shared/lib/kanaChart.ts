import { kana } from '@japanize/core';
import { padTerminal, terminalWidth, truncateTerminal } from './terminalText.js';

/** Vowel columns of the chart, in gojuon order. */
const VOWELS = ['a', 'i', 'u', 'e', 'o'] as const;
/** Cell width limits, in terminal columns. */
const MAX_CELL_WIDTH = 16;
const MIN_CELL_WIDTH = 8;
/** Width of the row label column. */
const LABEL_WIDTH = 6;

const GROUP_ORDER: kana.KanaGroup[] = ['seion', 'dakuon', 'handakuon', 'youon'];

const GROUP_TITLE: Record<kana.KanaGroup, string> = {
  seion: 'Seion',
  dakuon: 'Dakuon',
  handakuon: 'Handakuon',
  youon: 'Youon',
};

/** Romaji consonants that share a chart row in the seion and dakuon tables. */
const SEION_ROW: Record<string, string> = { sh: 's', ch: 't', ts: 't', f: 'h' };
const DAKUON_ROW: Record<string, string> = { j: 'z' };

/** Split romaji into consonant and vowel. Standalone ん ("n") has no vowel and goes to its own column. */
function splitRomaji(romaji: string): { consonant: string; vowel: string } {
  if (romaji === 'n') return { consonant: '', vowel: 'n' };
  return { consonant: romaji.slice(0, -1), vowel: romaji.slice(-1) };
}

function rowKey(group: kana.KanaGroup, consonant: string): string {
  if (group === 'seion') return SEION_ROW[consonant] ?? consonant;
  if (group === 'dakuon') return DAKUON_ROW[consonant] ?? consonant;
  return consonant;
}

interface ChartRow {
  label: string;
  cells: Map<string, string[]>;
}

/** Build the rows of one group: each row is a consonant, each cell holds the kana for one vowel. */
function buildRows(script: kana.KanaScript, group: kana.KanaGroup): ChartRow[] {
  const rows = new Map<string, ChartRow>();
  for (const entry of kana.kanaEntries({ script, group })) {
    const { consonant, vowel } = splitRomaji(entry.romaji);
    const key = rowKey(group, consonant);
    let row = rows.get(key);
    if (!row) {
      row = { label: key === '' ? '-' : `${key}-`, cells: new Map() };
      rows.set(key, row);
    }
    const cell = row.cells.get(vowel) ?? [];
    cell.push(`${entry.kana} ${entry.romaji}`);
    row.cells.set(vowel, cell);
  }
  return [...rows.values()];
}

/** "じ ji / ぢ ji" bila muat, kalau tidak "じ/ぢ ji" (kana homofon berbagi satu romaji). */
function cellText(items: readonly string[], showRomaji: boolean, width: number): string {
  const kanas = items.map((item) => item.split(' ')[0]);
  if (!showRomaji) return kanas.join(' / ');
  const full = items.join(' / ');
  return terminalWidth(full) < width ? full : `${kanas.join('/')} ${items[0].split(' ')[1]}`;
}

function renderRow(row: ChartRow, columns: readonly string[], showRomaji: boolean, width: number): string {
  const cells = columns.map((vowel) => {
    const items = row.cells.get(vowel);
    const text = items ? cellText(items, showRomaji, width) : '';
    return padTerminal(truncateTerminal(text, width), width);
  });
  return `${padTerminal(row.label, LABEL_WIDTH)}${cells.join('')}`.trimEnd();
}

/** Satu halaman geser: judul kelompok, header vokal (tetap), dan baris konsonan (bisa digulir). */
export interface KanaPage {
  title: string;
  header: string;
  rows: string[];
}

export interface KanaPageOptions {
  showRomaji?: boolean;
  /** lebar yang tersedia; sel dipersempit supaya semua kolom muat */
  width?: number;
}

/** Halaman seion, dakuon, handakuon dan youon untuk satu aksara. Antar baris diberi satu baris kosong. */
export function buildKanaPages(script: kana.KanaScript, options: KanaPageOptions = {}): KanaPage[] {
  const showRomaji = options.showRomaji ?? true;
  return GROUP_ORDER.flatMap((group) => {
    const rows = buildRows(script, group);
    if (rows.length === 0) return [];
    // Youon only uses a, u and o; the other groups use all five vowels.
    const vowels: readonly string[] = group === 'youon' ? ['a', 'u', 'o'] : VOWELS;
    const columns = rows.some((r) => r.cells.has('n')) ? [...vowels, 'n'] : vowels;
    const fitting = Math.floor(((options.width ?? Number.POSITIVE_INFINITY) - LABEL_WIDTH) / columns.length);
    const width = Math.min(MAX_CELL_WIDTH, Math.max(MIN_CELL_WIDTH, fitting));
    return {
      title: GROUP_TITLE[group],
      header: `${' '.repeat(LABEL_WIDTH)}${columns.map((v) => padTerminal(v, width)).join('')}`.trimEnd(),
      rows: rows.flatMap((row, i) => [...(i > 0 ? [''] : []), renderRow(row, columns, showRomaji, width)]),
    };
  });
}

/** Geser baris secara horizontal: positif = masuk dari kanan, negatif = masuk dari kiri. */
export function shiftLine(text: string, shift: number): string {
  if (shift >= 0) return `${' '.repeat(shift)}${text}`;
  let cut = 0;
  let index = 0;
  const chars = Array.from(text);
  while (index < chars.length && cut < -shift) cut += terminalWidth(chars[index++]);
  // karakter lebar yang terbelah di tepi diganti spasi supaya kolom tetap sejajar
  return `${' '.repeat(Math.max(0, cut + shift))}${chars.slice(index).join('')}`;
}
