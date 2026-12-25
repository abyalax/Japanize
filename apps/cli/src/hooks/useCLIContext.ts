import { stdin } from 'node:process';
import type { Question, QuizConfig } from '@japanize/core';
import type { useProgress, useVocabulary } from '@japanize/hooks';
import { useApp } from 'ink';
import React, { useMemo } from 'react';
import type { LimitState } from '../App';
import type { CliCtx, GrammarControls, LastQuiz, QuizControls, Screen } from '../command';
import { INACTIVE_GRAMMAR, INACTIVE_QUIZ } from '../command/inactiveControls.js';
import type { AppContext } from '../lib/db';
import type { GrammarParams } from '../lib/grammar';
import { inputModeManager } from '../lib/inputModeManager.js';
import { setTheme } from '../lib/theme.js';
import type { LearnApi } from '../onboarding/host';

export function useCliContext(
  app: AppContext,
  vocab: ReturnType<typeof useVocabulary>,
  progress: ReturnType<typeof useProgress>,
  setScreen: (screen: Screen) => void,
  setLog: (log: (prev: string[]) => string[]) => void,
  setGrammarView: (
    view: (prev: { params: GrammarParams; session: number }) => { params: GrammarParams; session: number },
  ) => void,
  setWordsLesson: (lesson: number | null) => void,
  setCardsVersion: (version: (v: number) => number) => void,
  setLimit: (limit: (prev: LimitState) => LimitState) => void,
  startQuiz: (config: QuizConfig, questions: Question[]) => void,
  lastQuiz: React.MutableRefObject<LastQuiz | null>,
  reloadDeck: (dir?: string) => void,
  currentScreen: Screen,
  learn: LearnApi,
  forceUpdate: () => void,
): CliCtx {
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
      openGrammar: (target, params = {}) => {
        setGrammarView((prev) => ({ params, session: prev.session + 1 }));
        setScreen(target);
      },
      exit,
      startQuiz,
      lastQuiz: () => lastQuiz.current,
      showWords: (lesson) => {
        setWordsLesson(lesson);
        setScreen('words');
      },
      showStats: () => {
        progress.refresh();
        setScreen('stats');
      },
      cardsChanged: () => {
        setCardsVersion((v) => v + 1);
        progress.refresh();
      },
      showSettings: () => {
        setScreen('settings');
      },
      showWeak: (limit = 10) => {
        setLimit((prev) => ({ ...prev, weak: limit }));
        setScreen('weak');
      },
      showHistory: (limit = 10) => {
        setLimit((prev) => ({ ...prev, history: limit }));
        setScreen('history');
      },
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
      setScreen,
      setLog,
      setGrammarView,
      setWordsLesson,
      setCardsVersion,
      setLimit,
      lastQuiz,
      reloadDeck,
      currentScreen,
      learn,
      forceUpdate,
    ],
  );
}
