import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { questionsOf } from '../cases/quiz-case.js';
import { CONCURRENCY, resultsOf } from '../index.js';
import { cli, makeEnv, parseEnvelope } from '../static-e2e-harness.js';

describe('e2e statis: --answer dan --answers', { concurrency: CONCURRENCY }, () => {
  test('--answers menentukan verdict setiap soal berdasarkan urutan', async () => {
    const env = makeEnv('answers');

    const probe = await cli([
      'quiz',
      '1',
      '-n',
      '2',
      '--no-shuffle',
      '--json',
      '--home',
      env.home,
      '--data',
      env.deck,
      '--fresh',
    ]);

    const keys = questionsOf(parseEnvelope(probe, 'preview').steps[0]).map((q) => (q.answers as string[])[0]);

    assert.equal(keys.length, 2);

    const result = await cli([
      'quiz',
      '1',
      '-n',
      '2',
      '--no-shuffle',
      '--answers',
      JSON.stringify([keys[0], 'zzzz']),
      '--json',
      '--home',
      env.home,
      '--data',
      env.deck,
      '--fresh',
    ]);

    const results = resultsOf(parseEnvelope(result, 'answers').steps[0]);

    assert.deepEqual(
      results.map((item) => item.verdict),
      ['correct', 'wrong'],
    );
  });

  test('--answer menentukan verdict untuk satu soal', async () => {
    const env = makeEnv('answer-single');

    const result = await cli([
      'translate',
      'id-ja',
      '1',
      '--answer',
      'zzzz',
      '--json',
      '--home',
      env.home,
      '--data',
      env.deck,
      '--fresh',
    ]);

    const item = (parseEnvelope(result, 'translate').steps[0].session?.items as { grade?: { verdict: string } }[])[0];

    assert.equal(item.grade?.verdict, 'wrong');
  });
});
