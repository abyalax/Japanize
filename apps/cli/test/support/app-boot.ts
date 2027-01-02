import './test-env.js';
import { rmSync } from 'node:fs';
import { bootTestApp } from './ink-harness.js';

/** Boots the app on a temp home; pass an earlier home/sample dir to simulate a restart. */
export async function boot(existingHome?: string, existingSampleDataDir?: string, columns = 100) {
  const result = await bootTestApp({
    columns,
    existingHome,
    existingSampleDataDir,
    removeHomeOnCleanup: false,
    removeSampleDataOnCleanup: false,
  });
  const { app, home, sampleDataDir } = result;
  const cleanup = (removeHome = true) => {
    result.instance?.unmount?.();
    app.db.close();
    if (removeHome && !existingHome && home) {
      rmSync(home, { recursive: true, force: true });
    }
    if (!existingSampleDataDir && sampleDataDir) {
      rmSync(sampleDataDir, { recursive: true, force: true });
    }
    if (existingHome === undefined) delete process.env.JAPANIZE_HOME;
    else process.env.JAPANIZE_HOME = existingHome;
  };
  return { ...result, cleanup };
}

export const count = (db: { prepare: (s: string) => { get: () => unknown } }, table: string) =>
  (db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;
