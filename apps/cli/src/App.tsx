import type { Question, QuizConfig, QuizRun } from '@japanize/core';
import { getCards, importDeck, loadSettings } from '@japanize/database';
import { type QuizOutcome, useProgress, useVocabulary } from '@japanize/hooks';
import { useStdout } from 'ink';
import type React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAudio, useCliContext, useGlobalInput } from './hooks/index.js';
import { type LastQuiz, registry, type Screen } from './lib/commands.js';
import type { AppContext } from './lib/db.js';
import type { GrammarParams } from './lib/grammar.js';
import { RenderAppLayout } from './screens/RenderAppLayout.js';

export interface AppProps {
  app: AppContext;
}

export interface LimitState {
  weak: number;
  history: number;
}

export interface QuizSession {
  /** berubah tiap sesi baru, supaya layar Quiz dibuat ulang (state bersih) */
  id: number;
  config: QuizConfig;
  questions: Question[];
}

// biome-ignore lint/complexity/noExcessiveLinesPerFunction: <for temporary>
export function App({ app }: AppProps): React.JSX.Element {
  const [screen, setScreen] = useState<Screen>('dashboard');
  const [paletteOpen, setPaletteOpen] = useState(true);
  const [log, setLog] = useState<string[]>([]);
  const [wordsLesson, setWordsLesson] = useState<number | null>(null);
  const [session, setSession] = useState<QuizSession | null>(null);
  const [cardsVersion, setCardsVersion] = useState(0);
  const [limit, setLimit] = useState<LimitState>({ weak: 10, history: 10 });
  const lastQuiz = useRef<LastQuiz | null>(null);
  const sessionCounter = useRef(0);
  const [grammarView, setGrammarView] = useState<{ params: GrammarParams; session: number }>({
    params: {},
    session: 0,
  });
  const [capturing, setCapturing] = useState(false);

  // Reset paletteOpen when leaving quiz screen
  useEffect(() => {
    if (screen !== 'quiz' && !paletteOpen) {
      setPaletteOpen(true);
    }
  }, [screen, paletteOpen]);

  const { stdout } = useStdout();
  const vocab = useVocabulary(app.dataDir);
  const progress = useProgress(app.db);
  const settings = useMemo(() => loadSettings(app.db), [app.db]);
  const audio = useAudio(app, screen);

  const imported = useRef(false);
  useEffect(() => {
    if (vocab.deck && !imported.current) {
      importDeck(app.db, vocab.deck);
      imported.current = true;
      setCardsVersion((v) => v + 1);
      progress.refresh();
    }
  }, [vocab.deck, app.db, progress]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: <cardsVersion ikut sebagai dependency: setelah deck diimpor, daftar kata harus dihitung ulang.>
  const cards = useMemo(() => getCards(app.db), [app.db, cardsVersion]);
  const lessonCount = useMemo(() => new Set(cards.map((c) => c.lesson)).size, [cards]);

  const startQuiz = useCallback((config: QuizConfig, questions: Question[]) => {
    sessionCounter.current += 1;
    setSession({ id: sessionCounter.current, config, questions });
    setScreen('quiz');
    setPaletteOpen(false);
  }, []);

  const reloadDeck = useCallback(() => {
    imported.current = false;
    setCardsVersion((v) => v + 1);
    progress.refresh();
  }, [progress]);

  const ctx = useCliContext(
    app,
    vocab,
    progress,
    setScreen,
    setLog,
    setGrammarView,
    setWordsLesson,
    setCardsVersion,
    setLimit,
    startQuiz,
    lastQuiz,
    reloadDeck,
    screen,
  );

  const handleSubmit = useCallback(
    (line: string) => {
      setPaletteOpen(false);
      if (line.trim() === '/' || line.trim() === '') return;
      registry.dispatch(ctx, line).catch((err: Error) => setLog((prev) => [...prev, `Error: ${err.message}`]));
    },
    [ctx],
  );

  const handleQuizFinish = useCallback(
    (run: QuizRun, outcome: QuizOutcome) => {
      progress.recordSession(run, outcome.summary);
      lastQuiz.current = { wrong: run.wrongQuestions(), config: run.config };
    },
    [progress],
  );

  useGlobalInput(screen, paletteOpen, capturing, setScreen, setPaletteOpen);

  return RenderAppLayout({
    stdout,
    settings,
    cards,
    lessonCount,
    screen,
    app,
    vocab,
    progress,
    wordsLesson,
    cardsVersion,
    session,
    grammarView,
    limit,
    handleQuizFinish,
    startQuiz,
    setScreen,
    setCapturing,
    paletteOpen,
    setPaletteOpen,
    log,
    ctx,
    audio,
    handleSubmit,
  });
}
