import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { questionsOf, WRONG_QUIZ } from '../cases/quiz-case.js';
import { CONCURRENCY } from '../index.js';
import { hasPayload, makeEnv, runScript } from '../static-e2e-harness.js';

describe('e2e statis: quiz weak words', { concurrency: CONCURRENCY }, () => {
  test('--weak tanpa kata lemah gagal dengan pesan', async () => {
    const env = makeEnv('quiz-weak-empty');

    const { envelope } = await runScript(env, ['/quiz --weak --auto correct']);

    const step = envelope.steps[0];

    assert.equal(step.ok, false);
    assert.ok(hasPayload(step), '/quiz --weak tidak boleh kosong');
    assert.equal(step.error?.kind, 'usage');
  });

  test('--weak hanya memuat kata yang pernah dijawab salah', async () => {
    const env = makeEnv('quiz-weak');

    const { envelope } = await runScript(env, ['/quiz --weak --auto correct', WRONG_QUIZ, '/quiz --weak --auto correct']);

    const wrongPrompts = new Set(questionsOf(envelope.steps[1]).map((question) => question.prompt));

    const weak = envelope.steps[2];

    assert.equal(weak.ok, true, JSON.stringify(weak.error));
    assert.equal(questionsOf(weak).length, 4);

    for (const question of questionsOf(weak)) {
      assert.ok(wrongPrompts.has(question.prompt), `soal --weak "${question.prompt}" bukan kata yang salah`);
    }
  });
});
