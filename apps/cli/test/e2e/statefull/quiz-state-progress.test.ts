import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { questionsOf, WRONG_QUIZ } from '../cases/quiz-case.js';
import { CONCURRENCY } from '../index.js';
import { makeEnv, runScript, textBlocks } from '../static-e2e-harness.js';

describe('e2e statis: quiz wrong statistics', { concurrency: CONCURRENCY }, () => {
  test('jawaban salah mengisi stats, weak, dan history', async () => {
    const env = makeEnv('after-quiz-stats');
    const { envelope } = await runScript(env, [WRONG_QUIZ, '/stats', '/weak', '/history']);
    const [, stats, weak, history] = envelope.steps;
    assert.equal((stats.view as { totals: { answers: number } }).totals.answers, 4);
    assert.equal((stats.view as { totals: { accuracy: number } }).totals.accuracy, 0);
    assert.equal((weak.view as { words: unknown[] }).words.length, 4);
    assert.equal((history.view as { sessions: unknown[] }).sessions.length, 1);
  });
});

describe('e2e statis: retry wrong words', { concurrency: CONCURRENCY }, () => {
  test('/retry mengulang hanya kata yang salah dan meningkatkan progres', async () => {
    const env = makeEnv('after-quiz-retry');
    const { envelope } = await runScript(env, [WRONG_QUIZ, '/stats', '/retry --auto correct', '/stats']);
    const [quiz, stats1, retry, stats2] = envelope.steps;
    const wrongWords = new Set(questionsOf(quiz).map((question) => question.prompt));
    assert.deepEqual(
      new Set(questionsOf(retry).map((question) => question.prompt)),
      wrongWords,
      '/retry harus mengulang kata yang salah saja',
    );
    assert.equal((retry.session as { summary: { correct: number } }).summary.correct, 4);
    assert.equal((stats1.view as { totals: { answers: number } }).totals.answers, 4);
    assert.equal((stats2.view as { totals: { answers: number; sessions: number } }).totals.answers, 8);
    assert.equal((stats2.view as { totals: { sessions: number } }).totals.sessions, 2);
  });
});

describe('e2e statis: due after retry', { concurrency: CONCURRENCY }, () => {
  test('/due --now +2d mengambil kata yang sudah jatuh tempo', async () => {
    const env = makeEnv('after-quiz-due');
    const { envelope, text } = await runScript(
      env,
      [WRONG_QUIZ, '/retry --auto correct', '/due --auto correct --now +2d', '/stats'],
      { text: true },
    );
    const [, , due, stats] = envelope.steps;
    assert.equal(due.ok, true, JSON.stringify(due.error));
    assert.ok(questionsOf(due).length > 0, '/due setelah +2d harus punya soal');
    assert.equal((stats.view as { totals: { sessions: number } }).totals.sessions, 3);
    for (const block of textBlocks(text?.stdout ?? '')) {
      assert.notEqual(block.body, '', `${block.header}: teks KOSONG`);
    }
  });
});
