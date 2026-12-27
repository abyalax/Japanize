// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const src = resolve(__dirname, '../src');
const files = readdirSync(src, { recursive: true, encoding: 'utf-8' })
  .filter((file) => /\.tsx?$/.test(file))
  .map((file) => ({ file: file.replaceAll('\\', '/'), code: readFileSync(join(src, file), 'utf-8') }));

/** Lapisan yang boleh diimpor tiap folder teratas. `app` bebas. */
const ALLOWED: Record<string, string[]> = {
  features: ['components', 'data', 'lib'],
  components: ['components', 'lib'],
  layouts: ['components', 'lib'],
  data: ['data', 'lib'],
  lib: ['lib'],
};

function targets(file: string, code: string): string[] {
  const specifiers = [...code.matchAll(/(?:from\s+|import\s*\(?\s*)['"]((?:@\/|\.)[^'"]*)['"]/g)].map((m) => m[1] as string);
  return specifiers.map((spec) =>
    spec.startsWith('@/') ? spec.slice(2) : relative(src, resolve(src, file, '..', spec)).replaceAll('\\', '/'),
  );
}

describe('aturan arsitektur', () => {
  it('impor mengikuti lapisan; fitur tidak saling import', () => {
    const violations = files.flatMap(({ file, code }) => {
      const [layer = '', feature] = file.split('/');
      const allowed = ALLOWED[layer];
      if (!allowed) return [];
      return targets(file, code)
        .filter((target) => {
          const [to = '', toFeature] = target.split('/');
          if (layer === 'features' && to === 'features') return toFeature !== feature;
          return !allowed.includes(to);
        })
        .map((target) => `${file} -> ${target}`);
    });
    expect(violations).toEqual([]);
  });

  it('tanpa warna hex atau modifier opacity di TS/TSX', () => {
    const colors = 'bg|surface|border|primary|ink|success|error|accent|muted|card|sidebar|foreground|background';
    const banned = new RegExp(`#[0-9a-fA-F]{3,8}\\b|\\b(?:bg|text|border|ring)-(?:${colors})[a-z-]*/\\d+`);
    expect(files.filter(({ code }) => banned.test(code)).map(({ file }) => file)).toEqual([]);
  });

  it('styles/tokens.css sama dengan docs/ui-tokens.css', () => {
    const read = (path: string) => readFileSync(resolve(__dirname, '..', path), 'utf-8');
    expect(read('src/styles/tokens.css')).toBe(read('docs/ui-tokens.css'));
  });
});
