import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { CONCURRENCY } from '../index.js';
import { makeEnv, runScript } from '../static-e2e-harness.js';

describe('e2e statis: backup', { concurrency: CONCURRENCY }, () => {
  test('/backup membuat file backup setelah quiz', async () => {
    const env = makeEnv('backup');
    const bak = join(env.tmp, 'bak');
    const { envelope } = await runScript(env, ['/quiz 1 -n 2 --auto correct', `/backup ${bak}`]);
    for (const step of envelope.steps) {
      assert.equal(step.ok, true, `${step.input}: ${JSON.stringify(step.error)}`);
    }
    assert.ok(readdirSync(bak).length > 0, 'backup tidak menghasilkan file');
  });
});

describe('e2e statis: restore', { concurrency: CONCURRENCY }, () => {
  test('/restore memulihkan DB ke kondisi backup', async () => {
    const env = makeEnv('backup-restore');
    const bak = join(env.tmp, 'bak');
    await runScript(env, ['/quiz 1 -n 2 --auto correct', `/backup ${bak}`]);
    const file = join(bak, readdirSync(bak)[0]);
    const { envelope } = await runScript(env, [
      '/history',
      '/quiz 1 -n 3 --auto wrong',
      '/history',
      `/restore ${file}`,
      '/history',
    ]);
    const counts = [0, 2, 4].map((index) => (envelope.steps[index].view?.sessions as unknown[]).length);
    assert.deepEqual(counts, [1, 2, 1], `riwayat sesi sebelum/sesudah quiz/setelah restore: ${counts}`);
    assert.equal(envelope.steps[3].ok, true, JSON.stringify(envelope.steps[3].error));
  });
});
