import { kana } from '@japanize/core';
import { padTerminal, truncateTerminal } from './terminalText.js';

/** Vowel columns of the chart, in gojuon order. */
const VOWELS = ['a', 'i', 'u', 'e', 'o'] as const;
/** Width of one cell, in terminal columns. */
const CELL_WIDTH = 16;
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

function renderRow(row: ChartRow, columns: readonly string[], showRomaji: boolean): string {
  const cells = columns.map((vowel) => {
    const items = row.cells.get(vowel);
    const text = items ? items.map((item) => (showRomaji ? item : item.split(' ')[0])).join(' / ') : '';
    return padTerminal(truncateTerminal(text, CELL_WIDTH), CELL_WIDTH);
  });
  return `${padTerminal(row.label, LABEL_WIDTH)}${cells.join('')}`.trimEnd();
}

/** Every printable line of the chart for one script, grouped into seion, dakuon, handakuon and youon. */
export function buildKanaLines(script: kana.KanaScript, options: { showRomaji?: boolean } = {}): string[] {
  const showRomaji = options.showRomaji ?? true;
  const lines: string[] = [];
  for (const group of GROUP_ORDER) {
    const rows = buildRows(script, group);
    if (rows.length === 0) continue;
    // Youon only uses a, u and o; the other groups use all five vowels.
    const columns: readonly string[] = group === 'youon' ? ['a', 'u', 'o'] : [...VOWELS];
    const extra = rows.some((r) => r.cells.has('n')) ? ['n'] : [];
    const allColumns = [...columns, ...extra];
    if (lines.length > 0) lines.push('');
    lines.push(`${GROUP_TITLE[group]}`);
    lines.push(`${' '.repeat(LABEL_WIDTH)}${allColumns.map((v) => padTerminal(v, CELL_WIDTH)).join('')}`.trimEnd());
    for (const row of rows) lines.push(renderRow(row, allColumns, showRomaji));
  }
  return lines;
}
