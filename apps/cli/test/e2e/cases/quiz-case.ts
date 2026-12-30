import assert from 'node:assert/strict';
import type { Case, StepResult } from '.';

export const WRONG_QUIZ = '/quiz 1 -n 4 --auto wrong';

export const questionsOf = (s: StepResult): Record<string, unknown>[] =>
  (s.session?.questions as Record<string, unknown>[]) ?? [];

export const outsideQuiz = (path: string): Case => ({
  path,
  build: () => ({ run: `/${path}` }),
  expect: {
    ok: false,
    error: 'usage',
    log: undefined,
    check: (s) => assert.match(s.error?.message ?? '', /saat quiz sedang berjalan/),
  },
});

export function quizCases(): Case[] {
  return [
    {
      path: 'quiz',
      build: () => ({ run: '/quiz 1 -n 3 --auto correct' }),
      expect: {
        session: 'quiz',
        status: 'finished',
        screen: 'quiz',
        check: (s) => {
          assert.equal(questionsOf(s).length, 3);
          assert.equal(s.session?.summary.correct, 3);
          assert.ok(Number(s.session?.recordedSessionId) >= 1, 'sesi quiz harus tersimpan (recordedSessionId)');
        },
      },
    },
    {
      path: 'retry',
      build: () => ({ setup: [WRONG_QUIZ], run: '/retry --auto correct' }),
      expect: {
        session: 'quiz',
        status: 'finished',
        check: (s) => {
          assert.equal(questionsOf(s).length, 4, '/retry harus mengulang 4 kata yang salah');
          assert.equal((s.session as unknown as { summary: { correct: number } }).summary.correct, 4);
        },
      },
    },
    {
      path: 'due',
      build: () => ({ setup: [WRONG_QUIZ], run: '/due -n 3 --auto correct --now +2d' }),
      expect: {
        session: 'quiz',
        status: 'finished',
        check: (s) => assert.ok(questionsOf(s).length > 0, '/due harus memuat soal'),
      },
    },
    outsideQuiz('hint'),
    outsideQuiz('skip'),
    outsideQuiz('stop'),
    outsideQuiz('pause'),
    outsideQuiz('resume'),
  ];
}
