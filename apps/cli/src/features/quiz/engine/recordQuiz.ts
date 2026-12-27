import type { Result } from '@japanize/core';
import type { LastQuiz } from '../../../commands';
import type { JsonObject } from '../../../static/types';
import type { DriveState } from './types';

const round2 = (n: number): number => Math.round(n * 100) / 100;

export function note(s: DriveState, position: number, type: string, extra: JsonObject = {}): void {
  s.events.push({ position, type, ...extra });
}

export function recordResult(s: DriveState, res: Result): void {
  s.results.push({
    position: s.results.length + 1,
    prompt: res.question.prompt,
    direction: res.question.direction,
    verdict: res.verdict,
    given: res.given,
    interpreted: res.interpreted,
    expected: [...res.question.shown],
    hints: res.hints,
    points: res.points,
    streak: s.run.streak,
    seconds: round2(res.seconds),
  });
  s.revealed = false;
}

/** Layar yang ditutup di tengah quiz tetap menyimpan hasil sementara (lihat useQuiz). */
export function persist(s: DriveState, answered: number): { recordedSessionId: number | null; lastQuiz: LastQuiz | null } {
  if (answered === 0) return { recordedSessionId: null, lastQuiz: null };
  const recordedSessionId = s.env.progress.recordSession(s.run, s.run.summary());
  return {
    recordedSessionId,
    lastQuiz: { wrong: s.run.wrongQuestions(), config: s.run.config },
  };
}
