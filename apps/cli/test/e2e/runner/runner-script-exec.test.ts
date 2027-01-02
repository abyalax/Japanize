import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { CONCURRENCY } from '../index.js';
import { cli, makeEnv, parseEnvelope } from '../static-e2e-harness.js';

describe('e2e statis: --script format teks', { concurrency: CONCURRENCY }, () => {
  test('komentar, baris kosong, opsi per langkah, dan jam sticky', async () => {
    const env = makeEnv('script-text');

    const flow = [
      '# komentar diabaikan',
      '/quiz 1 -n 4 --auto wrong --seed 3',
      '/retry --auto correct',
      '/due --auto correct --now +2d',
      '/stats',
      '',
    ].join('\n');

    const file = join(env.tmp, 'flow.txt');
    writeFileSync(file, flow);

    const result = parseEnvelope(
      await cli(['--script', file, '--json', '--home', env.home, '--data', env.deck, '--fresh']),
      'script file',
    );

    assert.equal(result.steps.length, 4);

    for (const step of result.steps) {
      assert.equal(step.ok, true, `${step.input}: ${JSON.stringify(step.error)}`);
    }

    assert.equal((result.steps[3].view as { totals: { sessions: number } }).totals.sessions, 3);
  });
});

describe('e2e statis: --script stdin', { concurrency: CONCURRENCY }, () => {
  test('membaca script dari stdin menggunakan "-"', async () => {
    const env = makeEnv('script-stdin');

    const flow = [
      '# komentar diabaikan',
      '/quiz 1 -n 4 --auto wrong --seed 3',
      '/retry --auto correct',
      '/due --auto correct --now +2d',
      '/stats',
      '',
    ].join('\n');

    const result = parseEnvelope(
      await cli(['--script', '-', '--json', '--home', env.home, '--data', env.deck, '--fresh'], { input: flow }),
      'script stdin',
    );

    assert.equal(result.steps.length, 4);
    assert.equal((result.steps[3].view as { totals: { sessions: number } }).totals.sessions, 3);
  });
});
