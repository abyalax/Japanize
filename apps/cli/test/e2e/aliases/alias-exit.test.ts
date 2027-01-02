import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { CONCURRENCY } from '../index.js';
import { cli, makeEnv, parseEnvelope } from '../static-e2e-harness.js';

describe('e2e statis: alias exit', { concurrency: CONCURRENCY }, () => {
  test('alias quit dan q menandai exit dengan kode keluar 0', async () => {
    for (const alias of ['quit', 'q']) {
      const env = makeEnv(`exit-${alias}`);
      const result = await cli([alias, '--json', '--home', env.home, '--data', env.deck]);

      assert.equal(result.code, 0, result.stderr);

      const step = parseEnvelope(result, alias).steps[0];

      assert.equal(step.command, 'exit');
      assert.equal(step.exit, true);
    }
  });
});
