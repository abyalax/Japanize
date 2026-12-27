import { type Question, questionLessons } from '@japanize/core';
import type { JsonObject } from '../../../static/types';
import type { DriveOutput, DriveState, Status } from './types';

function questionSnapshot(q: Question, index: number): JsonObject {
  return {
    position: index + 1,
    direction: q.direction,
    prompt: q.prompt,
    answers: [...q.answers],
    shown: [...q.shown],
    choices: [...q.choices],
    lessons: questionLessons(q),
  };
}

export function buildSession(
  s: DriveState,
  status: Status,
  answered: number,
  recordedSessionId: number | null,
): DriveOutput['session'] {
  const { run } = s;
  return {
    kind: 'quiz',
    status,
    paused: s.paused,
    config: { ...s.config, lessons: s.config.lessons ? [...s.config.lessons] : null },
    total: run.total,
    answered,
    questions: s.questions.map((q, i) => questionSnapshot(q, i)),
    events: s.events,
    results: s.results,
    summary: answered > 0 ? run.summary() : null,
    points: run.points,
    bestStreak: run.bestStreak,
    wrong: run.wrongQuestions().map((q) => q.prompt),
    unusedAnswers: [...s.queue],
    recordedSessionId,
  };
}
