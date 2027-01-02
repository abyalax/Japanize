import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { JsonObject, StepResult } from '../cases/index.js';
import { CONCURRENCY } from '../index.js';
import { makeEnv, runScript } from '../static-e2e-harness.js';

const eventsOf = (step: StepResult, index = 0) => ((step.session?.items as JsonObject[])[index].events as JsonObject[]) ?? [];

describe('e2e statis: build action tokens', { concurrency: CONCURRENCY }, () => {
  test('token h/u/c/s menjalankan aksi tanpa notice potongan palsu', async () => {
    const env = makeEnv('build-actions');

    const { envelope } = await runScript(env, [
      { command: '/build n-wa-n-desu 1', answers: ['h'] },
      { command: '/build n-wa-n-desu 1', answers: ['1 u'] },
      { command: '/build n-wa-n-desu 1', answers: ['1 c'] },
      { command: '/build n-wa-n-desu 1', answers: ['s'] },
    ]);

    const spurious = /Potongan '.*' tidak ada/;

    const types = envelope.steps.map((step) => eventsOf(step).map((event) => event.type));

    assert.ok(types[0].includes('hint'), `h harus memberi hint: ${types[0]}`);
    assert.ok(types[1].includes('undo'), `u harus undo: ${types[1]}`);
    assert.ok(types[2].includes('clear'), `c harus clear: ${types[2]}`);
    assert.ok(types[3].includes('skip'), `s harus skip: ${types[3]}`);

    for (const step of envelope.steps) {
      for (const event of eventsOf(step)) {
        assert.doesNotMatch(String(event.text ?? ''), spurious, `notice palsu: ${JSON.stringify(event)}`);
      }
    }

    assert.equal(envelope.steps[3].session?.items[0].grade?.verdict, 'skipped');
  });
});

describe('e2e statis: build verdicts', { concurrency: CONCURRENCY }, () => {
  test('--auto correct/wrong/close/skip menghasilkan verdict yang sesuai', async () => {
    const env = makeEnv('build-verdicts');

    const { envelope } = await runScript(env, [
      '/build n-wa-n-desu 1 --auto correct',
      '/build n-wa-n-desu 1 --auto wrong',
      '/build n-wa-n-desu 1 --auto close',
      '/build n-wa-n-desu 1 --auto skip',
    ]);

    const verdicts = envelope.steps.map((step) => step.session?.items[0].grade?.verdict);

    assert.deepEqual(verdicts, ['correct', 'wrong', 'close', 'skipped']);
  });
});

describe('e2e statis: build preview', { concurrency: CONCURRENCY }, () => {
  test('tanpa --answer/--auto menghasilkan preview tanpa menyimpan kesalahan', async () => {
    const env = makeEnv('build-preview');
    const { envelope } = await runScript(env, ['/build n-wa-n-desu 2', '/gstats']);

    const session = envelope.steps[0].session as {
      status: string;
      items: { expected: string }[];
    };

    assert.equal(session.status, 'preview');

    for (const item of session.items) {
      assert.ok(String(item.expected).length > 0, 'preview harus menampilkan kunci');
    }

    assert.equal(
      (
        envelope.steps[1].view as unknown as {
          mistakes: { total: number };
        }
      ).mistakes.total,
      0,
      'preview tidak boleh mencatat kesalahan',
    );
  });
});

describe('e2e statis: build incomplete', { concurrency: CONCURRENCY }, () => {
  test('susunan belum lengkap berstatus incomplete dan memberi peringatan', async () => {
    const env = makeEnv('build-incomplete');

    const { envelope } = await runScript(env, [
      {
        command: '/build n-wa-n-desu 2',
        answers: ['1'],
      },
    ]);

    const step = envelope.steps[0];

    assert.equal(step.session?.status, 'incomplete');
    assert.match(step.logs.join('\n'), /susunan belum lengkap/);
  });
});
