import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { questionsOf } from '../cases/quiz-case.js';
import { CONCURRENCY, resultsOf } from '../index.js';
import { makeEnv, runScript, textBlocks } from '../static-e2e-harness.js';

const modes = ['type', 'choice', 'flash'] as const;
const directions = ['meaning-ja', 'ja-meaning', 'mixed'] as const;

for (const mode of modes) {
  for (const direction of directions) {
    describe(`e2e statis: quiz mode=${mode} direction=${direction}`, {
      concurrency: CONCURRENCY,
    }, () => {
      test('quiz selesai dengan semua soal benar', async () => {
        const env = makeEnv(`quiz-${mode}-${direction}`);

        const { envelope, text } = await runScript(env, [`/quiz all -m ${mode} -d ${direction} -n 5 --auto correct`], {
          text: true,
        });

        const step = envelope.steps[0];

        assert.equal(step.ok, true, JSON.stringify(step.error));
        assert.equal(step.session?.status, 'finished');
        assert.equal(questionsOf(step).length, 5);
        assert.equal(resultsOf(step).length, 5);

        assert.equal(
          (step.session?.summary as unknown as Record<string, number>).correct,
          5,
          `mode ${mode}/${direction}: ${JSON.stringify(step.session?.summary)}`,
        );

        for (const question of questionsOf(step)) {
          assert.ok((question.answers as string[]).length > 0, 'soal tanpa kunci jawaban');
          assert.ok(String(question.prompt).length > 0, 'soal tanpa prompt');

          if (mode === 'choice') {
            assert.equal((question.choices as string[]).length, 4);
          }
        }

        assert.ok(textBlocks(text?.stdout ?? '')[0].body.includes('Ringkasan'), 'teks quiz harus memuat ringkasan');
      });
    });
  }
}
