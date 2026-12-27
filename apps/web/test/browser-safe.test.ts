// @vitest-environment node
import { resolve } from 'node:path';
import { build } from 'esbuild';
import { describe, expect, it } from 'vitest';

// dashboard belum punya src/index.ts, jadi diuji per subfolder
const packages = [
  ...['core', 'grammar', 'hooks', 'onboarding', 'router', 'sentences', 'shared'].map((name) => `${name}/src`),
  ...['aggregate', 'format', 'model'].map((name) => `dashboard/src/${name}`),
];

describe('paket bersama aman untuk browser', () => {
  it.each(packages)('packages/%s bisa di-bundle tanpa modul Node', async (name) => {
    // platform browser: impor `node:*` atau better-sqlite3 membuat build gagal
    const result = await build({
      entryPoints: [resolve(__dirname, `../../../packages/${name}/index.ts`)],
      bundle: true,
      platform: 'browser',
      format: 'esm',
      external: ['react', 'react-router'],
      write: false,
      logLevel: 'silent',
      metafile: true,
    });
    expect(Object.keys(result.metafile.inputs).filter((input) => input.includes('packages/database'))).toEqual([]);
  });
});
