import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { ScriptResult } from '../cases/index.js';
import { questionsOf } from '../cases/quiz-case.js';
import { CONCURRENCY } from '../index.js';
import { cli, makeEnv, parseEnvelope } from '../static-e2e-harness.js';

describe('e2e statis: --seed', { concurrency: CONCURRENCY }, () => {
  const runQuizWithSeed = async (env: ReturnType<typeof makeEnv>, seed: number) =>
    parseEnvelope(
      await cli([
        'quiz',
        'all',
        '-n',
        '8',
        '--auto',
        'correct',
        '--seed',
        String(seed),
        '--json',
        '--home',
        env.home,
        '--data',
        env.deck,
        '--fresh',
      ]),
      `seed ${seed}`,
    );

  test('seed sama menghasilkan soal yang sama', async () => {
    const env = makeEnv('seed-same');

    const [a, b] = await Promise.all([runQuizWithSeed(env, 11), runQuizWithSeed(env, 11)]);
    const prompts = (e: ScriptResult) => questionsOf(e.steps[0]).map((q) => q.prompt);

    assert.equal(a.seed, 11);
    assert.deepEqual(prompts(a), prompts(b));
  });

  test('seed berbeda menghasilkan urutan berbeda', async () => {
    const env = makeEnv('seed-different');

    const [a, b] = await Promise.all([runQuizWithSeed(env, 11), runQuizWithSeed(env, 12)]);
    const prompts = (e: ScriptResult) => questionsOf(e.steps[0]).map((q) => q.prompt);

    assert.notDeepEqual(prompts(a), prompts(b));
  });
});
