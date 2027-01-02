import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { WRONG_QUIZ } from '../cases/quiz-case.js';
import { CONCURRENCY } from '../index.js';
import { makeEnv, runScript } from '../static-e2e-harness.js';

describe('e2e statis: export progress', { concurrency: CONCURRENCY }, () => {
  test('/export menulis manifest JSON dan word statistics CSV', async () => {
    const env = makeEnv('export');
    const exp = join(env.tmp, 'exp');
    await runScript(env, [WRONG_QUIZ, '/build n-wa-n-desu 2 --auto correct', `/export ${exp}`]);
    const manifest = JSON.parse(readFileSync(join(exp, 'manifest.json'), 'utf8'));
    assert.ok(Object.keys(manifest).length > 0, 'manifest.json kosong');
    assert.ok(
      readFileSync(join(exp, 'word-stats.csv'), 'utf8').trim().split('\n').length >= 5,
      'word-stats.csv harus berisi header + 4 baris',
    );
  });
});

describe('e2e statis: import progress roundtrip', { concurrency: CONCURRENCY }, () => {
  test('reset lalu import mengembalikan statistik kata dan grammar', async () => {
    const env = makeEnv('roundtrip');
    const exp = join(env.tmp, 'exp');

    const { envelope } = await runScript(env, [
      WRONG_QUIZ,
      '/build n-wa-n-desu 2 --auto correct',
      '/stats',
      '/gstats',
      `/export ${exp}`,
      '/reset-stats',
      '/stats',
      `/import-progress ${exp}`,
      `/import-progress ${exp}`,
      '/stats',
      '/gstats',
    ]);

    const steps = envelope.steps;

    for (const step of steps) {
      assert.equal(step.ok, true, `${step.input}: ${JSON.stringify(step.error)}`);
    }

    assert.equal((steps[6].view as { totals: { answers: number } }).totals.answers, 0);

    assert.deepEqual(
      (steps[9].view as { totals: unknown }).totals,
      (steps[2].view as { totals: unknown }).totals,
      'statistik kata harus kembali sama',
    );

    assert.deepEqual(
      (steps[10].view as { patterns: unknown }).patterns,
      (steps[3].view as { patterns: unknown }).patterns,
      'statistik grammar harus kembali sama (import ulang aman/idempoten)',
    );
  });
});
