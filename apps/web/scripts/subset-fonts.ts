/**
 * Membuat subset Noto Serif JP berisi karakter yang dipakai data bawaan dan UI.
 * Jalankan ulang setelah data/ berubah: `pnpm --filter @japanize/web fonts:subset`.
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';

const WEIGHTS = [500, 600, 700] as const;
type Weight = (typeof WEIGHTS)[number];

/** `～` (placeholder di kosakata) tidak ada di file "japanese" fontsource; ambil dari potongan unicode-range-nya. */
const EXTRA = '～';

const web = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(web, 'src/assets/fonts');
const source = dirname(createRequire(import.meta.url).resolve('@fontsource/noto-serif-jp/package.json'));

const range = (from: number, to: number): string[] =>
  Array.from({ length: to - from + 1 }, (_, i) => String.fromCodePoint(from + i));

const codeOf = (char: string): number => char.codePointAt(0) ?? 0;

function textOf(path: string): string {
  if (statSync(path).isFile()) return /\.(csv|json|tsx?)$/.test(path) ? readFileSync(path, 'utf-8') : '';
  return readdirSync(path)
    .map((name) => textOf(join(path, name)))
    .join('');
}

/** Cek apakah `code` tercakup dalam nilai `unicode-range`, mis. "U+3000-30ff, U+ff5e". */
function inUnicodeRange(code: number, unicodeRange: string): boolean {
  return unicodeRange.split(',').some((part) => {
    const [from = Number.NaN, to = from] = part
      .trim()
      .slice(2)
      .split('-')
      .map((hex) => Number.parseInt(hex, 16));
    return code >= from && code <= to;
  });
}

function chunkWith(char: string, weight: Weight): Buffer {
  const css = readFileSync(join(source, `${weight}.css`), 'utf-8');
  const code = codeOf(char);
  const face = css.split('@font-face').find((block) => inUnicodeRange(code, block.match(/unicode-range:\s*([^;]+);/)?.[1] ?? ''));
  const file = face?.match(/files\/[\w-]+\.woff2/)?.[0];
  if (!file) throw new Error(`Tidak ada font untuk ${char}`);
  return readFileSync(join(source, file));
}

async function writeSubset(font: Buffer, text: string, filename: string): Promise<number> {
  const subset = await subsetFont(font, text, { targetFormat: 'woff2' });
  writeFileSync(join(out, filename), subset);
  return subset.length;
}

const chars = new Set<string>([
  ...range(0x20, 0x7e), // Latin dasar
  ...range(0x3000, 0x30ff), // tanda baca Jepang, hiragana, katakana
  ...range(0xff01, 0xff5e), // bentuk full-width
  ...[...(textOf(join(web, '../../data')) + textOf(join(web, 'src')))].filter((char) => codeOf(char) > 0x7e),
]);
const text = [...chars].sort().join('');

for (const weight of WEIGHTS) {
  const font = readFileSync(join(source, `files/noto-serif-jp-japanese-${weight}-normal.woff2`));
  const size = await writeSubset(font, text, `noto-serif-jp-subset-${weight}.woff2`);
  console.log(`${weight}: ${Math.round(size / 1024)} KB`);
  await writeSubset(chunkWith(EXTRA, weight), EXTRA, `noto-serif-jp-subset-extra-${weight}.woff2`);
}
writeFileSync(join(out, 'subset-chars.txt'), `${text}\n`);
