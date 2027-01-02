import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { JsonObject } from '../cases/index.js';
import { questionsOf } from '../cases/quiz-case.js';
import { CONCURRENCY } from '../index.js';
import { makeEnv, runScript } from '../static-e2e-harness.js';

// ─────────────────────────────────────────────────────────────────────────────
// Quiz flags
// ─────────────────────────────────────────────────────────────────────────────

describe('e2e statis: quiz flags', { concurrency: CONCURRENCY }, () => {
  test('--no-shuffle, --no-typo, dan --no-hints diteruskan ke config sesi', async () => {
    const env = makeEnv('quiz-flags');

    const { envelope } = await runScript(env, ['/quiz -l 2 -n 3 --no-shuffle --no-typo --no-hints --auto correct']);

    const step = envelope.steps[0];

    assert.equal(step.ok, true, JSON.stringify(step.error));

    const config = step.session?.config as JsonObject;

    assert.equal(config.shuffle, false);
    assert.equal(config.typo, false);
    assert.equal(config.hints, false);

    assert.deepEqual([...new Set(questionsOf(step).flatMap((question) => question.lessons as number[]))], [2]);
  });
});
