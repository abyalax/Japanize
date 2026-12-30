import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';

const template = fileURLToPath(new URL('./sw.js', import.meta.url));
const publicDir = fileURLToPath(new URL('../public', import.meta.url));

/** Font yang harus ada sejak load pertama; sisanya di-cache saat dipakai. */
const CORE_FONT = /(noto-serif-jp-subset-(extra-)?\d+|inter-latin(-ext)?-\d+-normal)-[\w-]+\.woff2$/;

export const isPrecached = (file: string): boolean => !/\.(woff2?|map)$/.test(file) || CORE_FONT.test(file);

const publicFiles = () =>
  readdirSync(publicDir, { recursive: true, encoding: 'utf-8' })
    .map((name) => join(publicDir, name))
    .filter((path) => statSync(path).isFile());

/** Tulis sw.js berisi daftar semua file hasil build. */
export function serviceWorker(): Plugin {
  return {
    name: 'japanize-service-worker',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const built = Object.keys(bundle).filter((file) => file !== 'index.html' && isPrecached(file));
      const extra = publicFiles().map((path) => relative(publicDir, path).replaceAll('\\', '/'));
      const urls = ['/', ...[...built, ...extra].sort().map((file) => `/${file}`)];

      // nama asset sudah ber-hash; index.html, public/, dan template perlu dihitung dari isinya
      const version = createHash('sha256').update(JSON.stringify(urls)).update(readFileSync(template));
      for (const path of publicFiles()) version.update(readFileSync(path));
      const html = bundle['index.html'];
      if (html?.type === 'asset') version.update(html.source);

      const source = readFileSync(template, 'utf-8')
        .replace("'japanize-__VERSION__'", `'japanize-${version.digest('hex').slice(0, 12)}'`)
        .replace('= __PRECACHE__;', `= ${JSON.stringify(urls)};`);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}
