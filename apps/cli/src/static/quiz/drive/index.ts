import * as grammar from '@japanize/grammar';
import type { GrammarPattern } from '@japanize/shared';
import type { AutoMode, JsonObject } from '../../types';
import type { Concrete } from '../types';

export const CYCLE: readonly Concrete[] = ['correct', 'wrong', 'close', 'skip'];
export const concrete = (auto: AutoMode, index: number): Concrete => (auto === 'cycle' ? CYCLE[index % CYCLE.length] : auto);

export function grammarSummary(attempts: readonly grammar.GrammarAttempt[], patterns: readonly GrammarPattern[]): JsonObject {
  const summary = grammar.summarizeSession(attempts);
  const titles = new Map(patterns.map((p) => [p.id, p.title] as const));
  return { ...summary, weakPatterns: summary.weakPatternIds.map((id) => ({ id, title: titles.get(id) ?? id })) };
}

export const attemptJson = (a: grammar.GrammarAttempt): JsonObject => ({
  patternId: a.patternId,
  exercise: a.exercise,
  verdict: a.grade.verdict,
  mistakeKind: a.grade.mistakeKind ?? null,
  at: a.at,
});

export { driveBuilder } from './driveBuilder';
export { drivePola } from './drivePola';
export { driveQuiz } from './driveQuiz';
export { driveTranslation } from './driveTranslation';
