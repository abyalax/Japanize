/** Blok penyusun layar dashboard: tiap baris adalah daftar segmen, sehingga scroll = memotong array. */
import { terminalWidth } from '../../../shared/lib/terminalText.js';
import { PALETTE } from '../../../shared/lib/theme.js';

export interface Segment {
  text: string;
  color?: string;
  bold?: boolean;
  dim?: boolean;
}

export interface Line {
  segments: Segment[];
  selected?: boolean;
}

export const seg = (text: string, style: Omit<Segment, 'text'> = {}): Segment => ({ text, ...style });
export const line = (...segments: (Segment | string)[]): Line => ({
  segments: segments.map((s) => (typeof s === 'string' ? seg(s) : s)),
});
export const blank = (): Line => line(' ');
export const dim = (text: string): Line => line(seg(text, { dim: true }));
export const title = (text: string): Line => line(seg(text, { bold: true, color: PALETTE.accent }));

/** Potong dengan "…" lalu isi spasi sampai tepat `width` sel terminal. */
export function fit(text: string, width: number): string {
  let out = text;
  if (terminalWidth(text) > width) {
    out = '';
    for (const char of text) {
      if (terminalWidth(`${out}${char}…`) > width) break;
      out += char;
    }
    out += '…';
  }
  return out + ' '.repeat(Math.max(0, width - terminalWidth(out)));
}

export function center(text: string, width: number): string {
  const left = Math.max(0, Math.floor((width - terminalWidth(text)) / 2));
  return `${' '.repeat(left)}${text}`;
}

export function bar(ratio: number, width: number): string {
  const filled = Math.round(Math.min(Math.max(ratio, 0), 1) * width);
  return '█'.repeat(filled) + '░'.repeat(width - filled);
}

const SPARKS = '▁▂▃▄▅▆▇█';

export function sparkline(values: readonly number[]): string[] {
  const peak = Math.max(0, ...values);
  return values.map((v) => (v <= 0 || peak === 0 ? '·' : SPARKS[Math.ceil((v / peak) * SPARKS.length) - 1]));
}

export const accuracyColor = (accuracy: number): string => (accuracy >= 70 ? PALETTE.ok : PALETTE.warn);
