import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { CONCURRENCY, PATTERN_COUNT } from '../index.js';
import { makeEnv, runScript, textBlocks } from '../static-e2e-harness.js';

describe('e2e statis: fresh DB statistics', { concurrency: CONCURRENCY }, () => {
  test('view read-only tetap menampilkan kondisi belum ada', async () => {
    const env = makeEnv('fresh-db-stats');
    const { envelope, text } = await runScript(env, ['/stats', '/weak', '/history', '/gstats'], { text: true });
    const [stats, weak, history, gstats] = envelope.steps;
    assert.equal((stats.view as { totals: { answers: number } }).totals.answers, 0);
    assert.equal((weak.view as { words: unknown[] }).words.length, 0);
    assert.equal((history.view as { sessions: unknown[] }).sessions.length, 0);

    assert.equal(
      (gstats.view as { patterns: unknown[] }).patterns.length,
      PATTERN_COUNT,
      '/gstats harus tetap mendaftar semua pola walau 0/0',
    );
    const blocks = textBlocks(text?.stdout ?? '');
    for (const block of blocks) {
      assert.notEqual(block.body, '', `${block.header}: teks KOSONG`);
    }
    assert.match(blocks[1].body, /Belum ada/);
    assert.match(blocks[2].body, /Belum ada/);
  });
});

describe('e2e statis: fresh DB due dan retry', { concurrency: CONCURRENCY }, () => {
  test('/due, /retry, dan /quiz --due menolak ketika belum ada kata jatuh tempo', async () => {
    const env = makeEnv('fresh-db-due');
    const { envelope } = await runScript(env, ['/due', '/retry', '/quiz --due']);
    for (const step of envelope.steps) {
      assert.equal(step.ok, false);
      assert.equal(step.error?.kind, 'usage');
      assert.ok(step.error?.message, `${step.input}: pesan galat kosong`);
    }
  });
});
