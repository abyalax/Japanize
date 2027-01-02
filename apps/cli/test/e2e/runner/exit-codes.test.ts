import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { CONCURRENCY } from '../index.js';
import { cli, makeEnv, parseEnvelope } from '../static-e2e-harness.js';

describe('e2e statis: exit codes', { concurrency: CONCURRENCY }, () => {
  test('mengembalikan 0 untuk perintah sukses', async () => {
    const env = makeEnv('exit-success');

    assert.equal((await cli(['version', '--home', env.home, '--data', env.deck, '--fresh'])).code, 0);
  });

  test('mengembalikan 1 untuk perintah gagal dan 2 untuk salah pakai runner', async () => {
    const env = makeEnv('exit-errors');
    const common = ['--home', env.home, '--data', env.deck, '--fresh'];

    assert.equal((await cli(['hint', ...common])).code, 1);

    const unknown = await cli(['tidak-ada-command', '--json', ...common]);
    assert.equal(unknown.code, 1);

    const step = parseEnvelope(unknown, 'unknown').steps[0];
    assert.equal(step.error?.kind, 'unknown-command');
    assert.ok(step.error?.hint);

    const misuse = await cli(common);
    assert.equal(misuse.code, 2);
    assert.ok(misuse.stderr.length > 0);
  });
});
