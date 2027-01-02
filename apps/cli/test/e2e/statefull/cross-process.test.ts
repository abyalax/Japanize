import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { CONCURRENCY } from '../index.js';
import { cli, makeEnv, parseEnvelope } from '../static-e2e-harness.js';

describe('e2e statis: persistensi antar-proses', { concurrency: CONCURRENCY }, () => {
  test('state tersimpan melalui --home bersama', async () => {
    const env = makeEnv('persist');
    const quiz = await env.cli(['quiz', '1', '-n', '3', '--auto', 'wrong', '--json']);
    assert.equal(quiz.code, 0, quiz.stderr);
    const stats = parseEnvelope(await env.cli(['stats', '--json']), 'stats').steps[0];
    assert.equal((stats.view as { totals: { answers: number } }).totals.answers, 3);
    const weak = parseEnvelope(await env.cli(['weak', '--json']), 'weak').steps[0];
    assert.equal((weak.view as { words: unknown[] }).words.length, 3);
  });

  test('settings tersimpan antar-proses tetapi --fresh menggunakan DB baru', async () => {
    const env = makeEnv('persist-settings');
    const set = await env.cli(['set', 'mode', 'flash', '--json']);
    assert.equal(set.code, 0, set.stderr);
    const settings = parseEnvelope(await env.cli(['settings', '--json']), 'settings').steps[0];
    assert.equal((settings.view as { settings: { mode: string } }).settings.mode, 'flash');
    const fresh = parseEnvelope(await cli(['stats', '--fresh', '--json', '--data', env.deck]), 'fresh').steps[0];
    assert.equal((fresh.view as { totals: { answers: number } }).totals.answers, 0, '--fresh harus DB baru');
  });
});
