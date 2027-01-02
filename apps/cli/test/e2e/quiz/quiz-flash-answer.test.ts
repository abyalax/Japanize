import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { CONCURRENCY, resultsOf } from '../index.js';
import { makeEnv, runScript } from '../static-e2e-harness.js';

describe('e2e statis: quiz flash answers', { concurrency: CONCURRENCY }, () => {
  test('jawaban kosong membuka kunci lalu y/n dihitung benar/salah', async () => {
    const env = makeEnv('quiz-flash');

    const { envelope } = await runScript(env, [
      {
        command: '/quiz 1 -n 2 -m flash',
        answers: ['', 'y', '', 'n'],
      },
    ]);

    const results = resultsOf(envelope.steps[0]);

    assert.deepEqual(
      results.map((result) => result.verdict),
      ['correct', 'wrong'],
    );
  });
});
