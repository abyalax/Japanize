import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { JsonObject } from '../cases/index.js';
import { CONCURRENCY } from '../index.js';
import { makeEnv, runScript } from '../static-e2e-harness.js';

describe('e2e statis: quiz session controls', { concurrency: CONCURRENCY }, () => {
  test(':hint, :skip, :pause, :resume, dan :stop tercatat sebagai event', async () => {
    const env = makeEnv('quiz-controls');

    const { envelope } = await runScript(env, [
      {
        command: '/quiz 1 -n 3',
        answers: [':hint', 'x', ':skip', ':pause', ':resume', '/stop'],
      },
      {
        command: '/quiz 1 -n 3 -m choice',
        answers: [':hint', '1', ':skip', ':stop'],
      },
    ]);

    const first = envelope.steps[0];
    assert.equal(first.ok, true, JSON.stringify(first.error));
    const kinds = (first.session?.events as JsonObject[]).map((event) => `${event.type}:${event.input ?? ''}`);

    for (const expected of ['command:hint', 'command:skip', 'command:pause', 'command:resume']) {
      assert.ok(kinds.includes(expected), `event ${expected} tidak ada: ${kinds}`);
    }

    assert.equal(first.session?.status, 'stopped');

    for (const event of (first.session?.events as JsonObject[]).filter((item) => item.type === 'command')) {
      assert.equal(event.error, null, `:${event.input} gagal di dalam quiz: ${event.error}`);
      assert.ok((event.logs as string[]).length > 0, `:${event.input} tidak memberi pesan (kosong)`);
    }

    assert.equal(envelope.steps[1].ok, true, JSON.stringify(envelope.steps[1].error));
  });
});
