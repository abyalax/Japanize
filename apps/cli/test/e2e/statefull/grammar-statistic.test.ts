import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { CONCURRENCY } from '../index.js';
import { makeEnv, runScript, textBlocks } from '../static-e2e-harness.js';

describe('e2e statis: grammar statistics', { concurrency: CONCURRENCY }, () => {
  test('/gstats dimulai tanpa kesalahan', async () => {
    const env = makeEnv('grammar-before');
    const { envelope } = await runScript(env, ['/gstats']);
    assert.equal((envelope.steps[0].view as { mistakes: { total: number } }).mistakes.total, 0);
  });

  test('/build dan /translate yang salah menambah kesalahan per pola', async () => {
    const env = makeEnv('grammar-after');
    const { envelope, text } = await runScript(
      env,
      ['/build n-wa-n-desu 2 --auto wrong', '/translate id-ja 2 --auto wrong', '/gstats'],
      { text: true },
    );
    const stats = envelope.steps[2];
    assert.equal((stats.view as { mistakes: { total: number } }).mistakes.total, 4, '2 kesalahan build + 2 translate');
    assert.match(textBlocks(text?.stdout ?? '')[2].body, /Kesalahan: 4/);
  });
});
