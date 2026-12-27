import type { Question, QuizConfig, QuizRun } from '@japanize/core';
import type { QuizOutcome } from '@japanize/hooks';
import { useCallback } from 'react';
import { registry as commandRegistry } from '../../commands/registry';
import type { CliCtx, LastQuiz, Screen } from '../../commands/types';
import type { LearnHost } from '../../features/onboarding/host';
import { reportQuiz } from '../../features/onboarding/report';
import type { createSessionStore } from '../../router/sessionStore';
import type { useAppRouter } from '../../shell/useAppRouter';

interface UseAppActionsOptions {
  navigator: ReturnType<typeof useAppRouter>['navigator'];
  sessions: ReturnType<typeof createSessionStore>;
  progress: ReturnType<typeof import('@japanize/hooks').useProgress>;
  learnHost: LearnHost;
  screenRef: { current: Screen };
  ctxRef: { current: CliCtx | null };
  lastQuiz: { current: LastQuiz | null };
  setPaletteOpen: (open: boolean) => void;
  setLog: (update: (previous: string[]) => string[]) => void;
}

export function useAppActions({
  navigator,
  sessions,
  progress,
  learnHost,
  screenRef,
  ctxRef,
  lastQuiz,
  setPaletteOpen,
  setLog,
}: UseAppActionsOptions) {
  const startQuiz = useCallback(
    (config: QuizConfig, questions: Question[]) => {
      navigator.go('quiz', {
        session: sessions.addQuiz(config, questions),
      });
      setPaletteOpen(false);
    },
    [navigator, sessions, setPaletteOpen],
  );

  const openGrammar = useCallback<CliCtx['openGrammar']>(
    (target, { useCookedMode, ...params } = {}) => {
      navigator.go(target, {
        ...params,
        session: sessions.addGrammar(useCookedMode),
      });
    },
    [navigator, sessions],
  );

  const handleSubmit = useCallback(
    async (line: string) => {
      setPaletteOpen(false);

      const run = (text: string) => {
        const ctx = ctxRef.current;
        if (!ctx) return Promise.resolve();

        return commandRegistry.dispatch(ctx, text).catch((err: Error) => {
          setLog((previous) => [...previous, `Error: ${err.message}`]);
        });
      };

      if (line.trim() === '/' || line.trim() === '') {
        // An empty dashboard prompt advances to the next learning step.
        if (screenRef.current === 'dashboard') await run('/learn');
        return;
      }

      await run(line);
    },
    [ctxRef, screenRef, setPaletteOpen, setLog],
  );

  const handleQuizFinish = useCallback(
    (run: QuizRun, outcome: QuizOutcome) => {
      progress.recordSession(run, outcome.summary);
      lastQuiz.current = {
        wrong: run.wrongQuestions(),
        config: run.config,
      };
      reportQuiz(learnHost, run);
    },
    [progress, learnHost, lastQuiz],
  );

  return { startQuiz, openGrammar, handleSubmit, handleQuizFinish };
}
