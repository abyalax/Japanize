import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { JsonObject } from '../cases/index.js';
import { CONCURRENCY, PATTERN_COUNT } from '../index.js';
import { hasPayload, listCommands, makeEnv, runScript, textBlocks } from '../static-e2e-harness.js';

describe('e2e statis: pattern detail', { concurrency: CONCURRENCY }, () => {
  test('/patterns <id> menampilkan rumus, penjelasan, dan contoh', async () => {
    const commands = await listCommands();
    const ids = commands
      .filter((command) => command.path[0] === 'patterns' && command.path.length === 2)
      .map((command) => command.path[1]);

    assert.equal(ids.length, PATTERN_COUNT);

    const env = makeEnv('patterns');
    const { envelope, text } = await runScript(
      env,
      ids.map((id) => `/patterns ${id}`),
      { text: true },
    );

    for (const [index, id] of ids.entries()) {
      const step = envelope.steps[index];

      assert.equal(step.ok, true, `/patterns ${id}: ${JSON.stringify(step.error)}`);

      const pattern = step.view?.pattern as JsonObject;

      assert.equal(pattern.id, id);
      assert.ok(String(pattern.formula).length > 0, `/patterns ${id}: formula kosong`);
      assert.ok(String(pattern.explanation).length > 0, `/patterns ${id}: penjelasan kosong`);
      assert.ok(pattern.examples.length > 0, `/patterns ${id}: contoh kosong`);
    }

    const blocks = textBlocks(text?.stdout ?? '');

    assert.equal(blocks.length, ids.length);

    for (const block of blocks) {
      assert.notEqual(block.body, '', `${block.header}: teks KOSONG`);
    }
  });
});

describe('e2e statis: pattern tidak valid', { concurrency: CONCURRENCY }, () => {
  test('/patterns <id-salah> gagal dengan pesan, bukan output kosong', async () => {
    const env = makeEnv('patterns-bad');
    const { envelope } = await runScript(env, ['/patterns tidak-ada']);

    const step = envelope.steps[0];

    assert.ok(hasPayload(step));
    assert.notEqual(step.error?.kind, 'internal');
  });
});
