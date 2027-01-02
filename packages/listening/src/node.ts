/** Entry khusus Node (`@japanize/listening/node`). Jangan diimpor dari kode browser. */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { MANIFEST_FILE, manifestTemplate, SIDECAR_FILE } from './catalog.js';

export { MANIFEST_FILE };

import { buildLibrary } from './derive.js';
import { type Catalog, ListeningError } from './types.js';

export function loadCatalog(dir: string): Catalog {
  if (!existsSync(dir)) throw new ListeningError(`Folder audio tidak ditemukan: ${dir}`);
  const files = readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => relative(dir, join(e.parentPath, e.name)).split(sep).join('/'));
  const manifestPath = join(dir, MANIFEST_FILE);
  const manifest = existsSync(manifestPath) ? readFileSync(manifestPath, 'utf-8') : undefined;
  const texts = new Map(
    files
      .map((f) => [f.slice(f.lastIndexOf('/') + 1), f] as const)
      .filter(([name]) => SIDECAR_FILE.test(name))
      .map(([name, f]) => [name.toLowerCase(), readFileSync(join(dir, f), 'utf-8')]),
  );
  return buildLibrary(files, texts, manifest);
}

/** Tidak pernah menimpa manifest yang sudah ada. */
export function writeManifestTemplate(dir: string): string {
  const target = join(dir, MANIFEST_FILE);
  if (existsSync(target)) throw new ListeningError(`${target} sudah ada, tidak ditimpa`);
  writeFileSync(target, manifestTemplate(loadCatalog(dir).tracks), { encoding: 'utf-8', flag: 'wx' });
  return target;
}
