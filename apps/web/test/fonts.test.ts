// @vitest-environment node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { seedFiles } from './seedFiles';

describe('subset font Jepang', () => {
  it('memuat semua kana dan kanji di data bawaan (bila gagal: pnpm fonts:subset)', () => {
    const covered = new Set(readFileSync(resolve(__dirname, '../src/assets/fonts/subset-chars.txt'), 'utf-8'));
    const used =
      Object.values(seedFiles())
        .join('')
        .match(/[\u3040-\u30ff\u4e00-\u9fff]/g) ?? [];
    expect([...new Set(used)].filter((char) => !covered.has(char))).toEqual([]);
  });
});
