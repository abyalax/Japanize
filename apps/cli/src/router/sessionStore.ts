import type { Question, QuizConfig } from '@japanize/core';

export interface QuizSession {
  /** berubah tiap sesi baru, supaya layar Quiz dibuat ulang (state bersih) */
  id: number;
  config: QuizConfig;
  questions: Question[];
}

/** Session data that does not belong in a URL: quiz questions and terminal-only flags. */
export function createSessionStore() {
  let counter = 0;
  const quizzes = new Map<number, QuizSession>();
  const cooked = new Set<number>();
  return {
    addQuiz(config: QuizConfig, questions: Question[]): number {
      counter += 1;
      quizzes.set(counter, { id: counter, config, questions });
      // Older sessions are closed and can never be reopened; keep only the previous one.
      for (const id of quizzes.keys()) if (quizzes.size > 2) quizzes.delete(id);
      return counter;
    },
    quiz: (id: number | undefined): QuizSession | undefined => (id === undefined ? undefined : quizzes.get(id)),
    addGrammar(useCookedMode: boolean | undefined): number {
      counter += 1;
      if (useCookedMode) cooked.add(counter);
      return counter;
    },
    usesCookedMode: (id: number): boolean => cooked.has(id),
  };
}

export type SessionStore = ReturnType<typeof createSessionStore>;
