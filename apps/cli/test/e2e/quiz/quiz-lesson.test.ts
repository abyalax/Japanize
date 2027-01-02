import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { questionsOf } from '../cases/quiz-case.js';
import { CONCURRENCY } from '../index.js';
import { makeEnv, runScript } from '../static-e2e-harness.js';

// ─────────────────────────────────────────────────────────────────────────────
// Quiz lesson specification
// ─────────────────────────────────────────────────────────────────────────────

const lessonSpecs: Array<[string, number[]]> = [
  ['1', [1]],
  ['2', [2]],
  ['1-2', [1, 2]],
  ['1,2', [1, 2]],
  ['all', [1, 2]],
];

for (const [spec, expected] of lessonSpecs) {
  describe(`e2e statis: quiz lesson ${spec}`, { concurrency: CONCURRENCY }, () => {
    test(`hanya mengambil soal dari pelajaran ${expected.join(', ')}`, async () => {
      const env = makeEnv(`quiz-lesson-${spec}`);

      const { envelope } = await runScript(env, [`/quiz ${spec} -n 12 --auto correct`]);

      const step = envelope.steps[0];

      assert.equal(step.ok, true, JSON.stringify(step.error));
      assert.ok(questionsOf(step).length > 0, `/quiz ${spec}: tidak ada soal`);

      const lessons = new Set(questionsOf(step).flatMap((question) => question.lessons as number[]));

      assert.deepEqual([...lessons].sort(), [...expected].sort());
    });
  });
}
