/**
 * Membuat subset Noto Serif JP berisi karakter yang dipakai data bawaan dan UI.
 * Jalankan ulang setelah data/ berubah: `pnpm --filter @japanize/web fonts:subset`.
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';

const web = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(web, 'src/assets/fonts');
const source = dirname(createRequire(import.meta.url).resolve('@fontsource/noto-serif-jp/package.json'));

const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => String.fromCodePoint(from + i));

function textOf(path) {
  if (statSync(path).isFile()) return /\.(csv|json|tsx?)$/.test(path) ? readFileSync(path, 'utf-8') : '';
  return readdirSync(path)
    .map((name) => textOf(join(path, name)))
    .join('');
}

const chars = new Set([
  ...range(0x20, 0x7e), // Latin dasar
  ...range(0x3000, 0x30ff), // tanda baca Jepang, hiragana, katakana
  ...range(0xff01, 0xff5e), // bentuk full-width
  ...[...(textOf(join(web, '../../data')) + textOf(join(web, 'src')))].filter((char) => char.codePointAt(0) > 0x7e),
]);
const text = [...chars].sort().join('');

/** `～` (placeholder di kosakata) tidak ada di file "japanese" fontsource; ambil dari potongan unicode-range-nya. */
const EXTRA = '～';

function chunkWith(char, weight) {
  const css = readFileSync(join(source, `${weight}.css`), 'utf-8');
  const code = char.codePointAt(0);
  const face = css.split('@font-face').find((block) =>
    (block.match(/unicode-range:\s*([^;]+);/)?.[1] ?? '').split(',').some((part) => {
      const [from, to = from] = part
        .trim()
        .slice(2)
        .split('-')
        .map((hex) => Number.parseInt(hex, 16));
      return code >= from && code <= to;
    }),
  );
  const file = face?.match(/files\/[\w-]+\.woff2/)?.[0];
  if (!file) throw new Error(`Tidak ada font untuk ${char}`);
  return readFileSync(join(source, file));
}

for (const weight of [500, 600, 700]) {
  const font = readFileSync(join(source, `files/noto-serif-jp-japanese-${weight}-normal.woff2`));
  const subset = await subsetFont(font, text, { targetFormat: 'woff2' });
  writeFileSync(join(out, `noto-serif-jp-subset-${weight}.woff2`), subset);
  console.log(`${weight}: ${Math.round(subset.length / 1024)} KB`);
  const extra = await subsetFont(chunkWith(EXTRA, weight), EXTRA, { targetFormat: 'woff2' });
  writeFileSync(join(out, `noto-serif-jp-subset-extra-${weight}.woff2`), extra);
}
writeFileSync(join(out, 'subset-chars.txt'), `${text}\n`);
