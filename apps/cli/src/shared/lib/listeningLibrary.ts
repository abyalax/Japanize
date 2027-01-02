/** Folder audio listening: env JAPANIZE_LISTENING, default <dataDir>/audio. */
import { join, resolve } from 'node:path';
import type { Catalog } from '@japanize/listening';
import { loadCatalog } from '@japanize/listening/node';

export const ENV_LISTENING = 'JAPANIZE_LISTENING';

export interface Library extends Catalog {
  dir: string | null;
  error: string | null;
}

export function listeningDir(dataDir: string | null, env: NodeJS.ProcessEnv = process.env, appRoot?: string): string | null {
  const custom = env[ENV_LISTENING];
  console.log('listeningDir - custom:', custom, 'appRoot:', appRoot, 'dataDir:', dataDir);
  if (custom) {
    // Resolve relative to project root if provided, otherwise relative to cwd
    const resolved = appRoot ? resolve(appRoot, custom) : resolve(custom);
    console.log('listeningDir - resolved path:', resolved);
    return resolved;
  }
  if (dataDir) return join(dataDir, 'audio');
  return 'notes/Minna no Nihongo 1/Listening';
}

/** Tidak pernah melempar: folder hilang atau listening.json rusak menjadi `error`. */
export function loadLibrary(dataDir: string | null, appRoot?: string): Library {
  const dir = listeningDir(dataDir, process.env, appRoot);
  const empty = { dir, tracks: [], warnings: [] };
  if (!dir) return { ...empty, error: `Belum ada folder audio. Set env ${ENV_LISTENING}.` };
  try {
    return { dir, error: null, ...loadCatalog(dir) };
  } catch (error) {
    return { ...empty, error: error instanceof Error ? error.message : String(error) };
  }
}
