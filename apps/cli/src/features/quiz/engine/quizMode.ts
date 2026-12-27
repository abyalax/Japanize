import type { Question, QuizConfig } from '@japanize/core';

// Quiz
export type QuizInputMode = 'type' | 'choice' | 'flash';

export function effectiveMode(config: QuizConfig, q: Question): QuizInputMode {
  return config.mode === 'choice' && q.choices.length === 0 ? 'type' : config.mode;
}
