import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { CONCURRENCY, REPO } from '../index.js';

describe('e2e statis: logging', { concurrency: CONCURRENCY }, () => {
  test('logger menulis file log untuk jejak hasil e2e', () => {
    const dir = process.env.JAPANIZE_E2E_LOG_DIR ?? join(REPO, 'logs');

    const files = existsSync(dir) ? readdirSync(dir).filter((file) => /^japanize-\d{4}-\d{2}-\d{2}\.log$/.test(file)) : [];

    assert.ok(files.length > 0, `tidak ada file log di ${dir}`);

    const content = readFileSync(join(dir, files.sort().at(-1) as string), 'utf8');

    assert.match(content, /\[INFO\] \[e2e\] mulai/);
  });
});
