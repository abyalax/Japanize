import { stdin } from 'node:process';
import type { Question, QuizConfig } from '@japanize/core';
import type { useProgress, useVocabulary } from '@japanize/hooks';
import type { Navigator } from '@japanize/router';
import { useApp } from 'ink';
import React, { useMemo } from 'react';
import { INACTIVE_GRAMMAR, INACTIVE_QUIZ } from '../commands/inactiveControls';
import type { CliCtx, GrammarControls, LastQuiz, QuizControls, Screen } from '../commands/types';
import type { LearnApi } from '../features/onboarding/host';
import type { AppContext } from '../shared/lib/db';
import { inputModeManager } from '../shared/lib/inputModeManager';
import { setTheme } from '../shared/lib/theme';

export interface CliContextOptions {
  app: AppContext;
  vocab: ReturnType<typeof useVocabulary>;
  progress: ReturnType<typeof useProgress>;
  navigator: Navigator;
  setScreen: (screen: Screen) => void;
  setLog: (log: (prev: string[]) => string[]) => void;
  openGrammar: CliCtx['openGrammar'];
  setCardsVersion: (version: (v: number) => number) => void;
  startQuiz: (config: QuizConfig, questions: Question[]) => void;
  lastQuiz: React.MutableRefObject<LastQuiz | null>;
  reloadDeck: (dir?: string) => void;
  currentScreen: Screen;
  learn: LearnApi;
  forceUpdate: () => void;
}

export function useCliContext({
  app,
  vocab,
  progress,
  navigator,
  setScreen,
  setLog,
  openGrammar,
  setCardsVersion,
  startQuiz,
  lastQuiz,
  reloadDeck,
  currentScreen,
  learn,
  forceUpdate,
}: CliContextOptions): CliCtx {
  const { exit: inkExit } = useApp();
  // Ink unmounts asynchronously after exit(). Stop accepting terminal input now so a
  // second Enter is not needed to release the interactive process.
  const exit = React.useCallback(() => {
    // Force restore raw mode in case it was left in cooked mode (e.g., from quiz IME input)
    inputModeManager.forceRestoreRawMode();
    try {
      stdin.setRawMode(false);
    } catch {
      // Ignore if already not in raw mode
    }
    stdin.pause();
    inkExit();
  }, [inkExit]);

  // Default quiz controls (no-op) - overridden by Quiz screen when active
  // Use useRef to make it mutable across re-renders
  const quizRef = React.useRef<QuizControls>(INACTIVE_QUIZ);

  // Default grammar controls (no-op) - overridden by GrammarBuilder while /build is shown
  const grammarRef = React.useRef<GrammarControls>(INACTIVE_GRAMMAR);

  return useMemo(
    () => ({
      app: { ...app, deck: vocab.deck },
      progress,
      log: (message: string) => setLog((prev) => [...prev, message]),
      setScreen,
      openGrammar,
      exit,
      startQuiz,
      lastQuiz: () => lastQuiz.current,
      showWords: (lesson) => navigator.go('words', { lesson: lesson === null ? undefined : lesson }),
      showStats: (request) => {
        progress.refresh();
        navigator.go('stats', request);
      },
      cardsChanged: () => {
        setCardsVersion((v) => v + 1);
        progress.refresh();
      },
      showSettings: () => {
        setScreen('settings');
      },
      showListening: (lesson) => navigator.go('listening', { lesson }),
      showWeak: (limit = 10) => navigator.go('weak', { limit }),
      showHistory: (limit = 10) => navigator.go('history', { limit }),
      reloadDeck,
      quiz: quizRef,
      grammar: grammarRef,
      learn,
      currentScreen,
      setTheme: (theme) => {
        setTheme(theme);
        forceUpdate();
      },
    }),
    [
      app,
      vocab.deck,
      progress,
      exit,
      startQuiz,
      navigator,
      setScreen,
      setLog,
      openGrammar,
      setCardsVersion,
      lastQuiz,
      reloadDeck,
      currentScreen,
      learn,
      forceUpdate,
    ],
  );
}
