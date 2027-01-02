import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { CONCURRENCY } from '../index.js';
import { makeEnv, runScript } from '../static-e2e-harness.js';

describe('e2e statis: search romaji dan katakana', { concurrency: CONCURRENCY }, () => {
  test('romaji dan katakana menemukan kata kana', async () => {
    const env = makeEnv('search');
    const { envelope } = await runScript(env, ['/search watashi', '/search sensei', '/search ワタシ']);

    for (const step of envelope.steps) {
      assert.match(step.logs.join('\n'), /Ditemukan \d+ kata/, `${step.input}: kosong`);
    }
  });
});

describe('e2e statis: search invalid', { concurrency: CONCURRENCY }, () => {
  test('kata yang tidak ditemukan dan argumen kosong memberi pesan', async () => {
    const env = makeEnv('search-invalid');
    const { envelope } = await runScript(env, ['/search zzzzzz', '/search']);

    assert.match(envelope.steps[0].logs.join('\n'), /Tidak ditemukan/);
    assert.equal(envelope.steps[1].error?.kind, 'usage');
  });
});
