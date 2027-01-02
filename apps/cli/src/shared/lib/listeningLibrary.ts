/** Folder audio listening: env JAPANIZE_LISTENING, default <dataDir>/audio. */
import { join, resolve } from 'node:path';
import type { Catalog } from '@japanize/listening';
import { loadCatalog } from '@japanize/listening/node';

export const ENV_LISTENING = 'JAPANIZE_LISTENING';

export interface Library extends Catalog {
  dir: string | null;
  error: string | null;
}

export function listeningDir(dataDir: string | null, env: NodeJS.ProcessEnv = process.env): string | null {
  const custom = env[ENV_LISTENING];
  if (custom) return resolve(custom);
  return dataDir ? join(dataDir, 'audio') : null;
}

/** Tidak pernah melempar: folder hilang atau listening.json rusak menjadi `error`. */
export function loadLibrary(dataDir: string | null): Library {
  const dir = listeningDir(dataDir);
  const empty = { dir, tracks: [], warnings: [] };
  if (!dir) return { ...empty, error: `Belum ada folder audio. Set env ${ENV_LISTENING}.` };
  try {
    return { dir, error: null, ...loadCatalog(dir) };
  } catch (error) {
    return { ...empty, error: error instanceof Error ? error.message : String(error) };
  }
}
