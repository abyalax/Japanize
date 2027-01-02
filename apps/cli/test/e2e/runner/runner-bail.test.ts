import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { CONCURRENCY } from '../index.js';
import { cli, makeEnv, parseEnvelope, writeScript } from '../static-e2e-harness.js';

describe('e2e statis: --bail', { concurrency: CONCURRENCY }, () => {
  test('tanpa --bail semua langkah tetap dijalankan', async () => {
    const env = makeEnv('no-bail');
    const file = writeScript(env, ['/version', '/hint', '/stats']);

    const result = parseEnvelope(
      await cli(['--script', file, '--json', '--home', env.home, '--data', env.deck, '--fresh']),
      'no bail',
    );

    assert.equal(result.steps.length, 3);
    assert.equal(result.exitCode, 1);
  });

  test('--bail menghentikan script pada galat pertama', async () => {
    const env = makeEnv('bail');
    const file = writeScript(env, ['/version', '/hint', '/stats']);

    const result = await cli(['--script', file, '--json', '--bail', '--home', env.home, '--data', env.deck, '--fresh']);

    assert.equal(result.code, 1);
    assert.equal(parseEnvelope(result, 'bail').steps.length, 2);
  });
});
