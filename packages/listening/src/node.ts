/** Entry khusus Node (`@japanize/listening/node`). Jangan diimpor dari kode browser. */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { buildCatalog, manifestTemplate, parseManifest } from './catalog.js';
import { type Catalog, ListeningError } from './types.js';

export const MANIFEST_FILE = 'listening.json';

export function loadCatalog(dir: string): Catalog {
  if (!existsSync(dir)) throw new ListeningError(`Folder audio tidak ditemukan: ${dir}`);
  const files = readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => relative(dir, join(e.parentPath, e.name)).split(sep).join('/'));
  const manifestPath = join(dir, MANIFEST_FILE);
  const manifest = existsSync(manifestPath) ? parseManifest(readFileSync(manifestPath, 'utf-8')) : undefined;
  return buildCatalog(files, manifest);
}

/** Tidak pernah menimpa manifest yang sudah ada. */
export function writeManifestTemplate(dir: string): string {
  const target = join(dir, MANIFEST_FILE);
  if (existsSync(target)) throw new ListeningError(`${target} sudah ada, tidak ditimpa`);
  writeFileSync(target, manifestTemplate(loadCatalog(dir).tracks), { encoding: 'utf-8', flag: 'wx' });
  return target;
}
