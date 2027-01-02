import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { CONCURRENCY } from '../index.js';
import { cli, makeEnv, parseEnvelope } from '../static-e2e-harness.js';

describe('e2e statis: format output', { concurrency: CONCURRENCY }, () => {
  test('--compact menghasilkan satu baris JSON', async () => {
    const env = makeEnv('compact');

    const result = await cli(['version', '--compact', '--home', env.home, '--data', env.deck, '--fresh']);

    assert.equal(result.code, 0, result.stderr);
    assert.equal(result.stdout.trim().split('\n').length, 1);
    assert.equal(parseEnvelope(result, 'compact').steps[0].logs[0].startsWith('japanize v'), true);
  });

  test('--json tidak tercemar logger console', async () => {
    const env = makeEnv('json-logger');

    const result = await cli(['stats', '--json', '--home', env.home, '--data', env.deck, '--fresh'], {
      env: {
        JAPANIZE_LOG_ENABLED: 'true',
        JAPANIZE_LOG_LEVEL: 'debug',
        JAPANIZE_LOG_TO_CONSOLE: 'true',
        JAPANIZE_LOG_TO_FILE: 'false',
      },
    });

    assert.equal(parseEnvelope(result, 'noisy').steps[0].view?.kind, 'stats', 'log ke console tidak boleh mencemari stdout JSON');
  });
});
