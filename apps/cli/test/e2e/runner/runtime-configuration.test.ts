import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { JsonObject } from '../cases/index.js';
import { CONCURRENCY } from '../index.js';
import { cli, makeEnv, parseEnvelope } from '../static-e2e-harness.js';

describe('e2e statis: --set', { concurrency: CONCURRENCY }, () => {
  test('--set k=v berlaku untuk perintah yang dijalankan', async () => {
    const env = makeEnv('set-flag');

    const result = await cli([
      'quiz',
      '1',
      '-n',
      '3',
      '--auto',
      'correct',
      '--set',
      'mode=choice',
      '--set',
      'direction=ja-meaning',
      '--json',
      '--home',
      env.home,
      '--data',
      env.deck,
      '--fresh',
    ]);

    assert.equal(result.code, 0, result.stderr);

    const config = parseEnvelope(result, 'set-flag').steps.at(-1)?.session?.config as JsonObject;

    assert.equal(config.mode, 'choice');
    assert.equal(config.direction, 'ja-meaning');
  });
});
