import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { CONCURRENCY, EXTRA_CSV } from '../index.js';
import { makeEnv, runScript } from '../static-e2e-harness.js';

describe('e2e statis: data directory', { concurrency: CONCURRENCY }, () => {
  test('/data mengganti deck aktif dan memperbarui lessons, words, dashboard', async () => {
    const env = makeEnv('decks');
    const extra = join(env.tmp, 'extra');

    mkdirSync(extra, { recursive: true });
    writeFileSync(join(extra, 'kosakata.csv'), EXTRA_CSV);

    const { envelope } = await runScript(env, [
      `/data ${extra}`,
      '/lessons',
      '/words 1',
      'dashboard',
      `/set dataDir ${env.deck}`,
      '/lessons',
      `/import ${extra}`,
      '/words all',
    ]);

    const steps = envelope.steps;

    for (const step of steps) {
      assert.equal(step.ok, true, `${step.input}: ${JSON.stringify(step.error)}`);
    }

    assert.match(steps[1].logs.join('\n'), /1 pelajaran, 2 kata/);
    assert.equal(steps[2].view?.count, 2);
    assert.equal(steps[3].view?.cardCount, 2);
    assert.match(steps[5].logs.join('\n'), /1 pelajaran,.* kata/);
  });
});
