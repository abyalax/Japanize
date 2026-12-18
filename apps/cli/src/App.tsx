import type { Question, QuizConfig, QuizRun } from '@japanize/core';
import { getCards, importDeck, loadSettings } from '@japanize/database';
import { type QuizOutcome, useProgress, useVocabulary } from '@japanize/hooks';
import { Box, Text, useApp, useInput, useStdout } from 'ink';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CommandPalette } from './components/CommandPalette.js';
import { Header } from './components/Header.js';
import { StatusBar } from './components/StatusBar.js';
import { type AudioService, createAudioService } from './lib/audio.js';
import { type CliCtx, type LastQuiz, type QuizControls, registry, type Screen } from './lib/commands.js';
import { type AppContext, resolveHome } from './lib/db.js';
import { type GrammarParams, loadGrammar } from './lib/grammar.js';
import { LOG_SLOT_LINES } from './lib/layout.js';
import { retryQuestions } from './lib/quiz.js';
import { Dashboard } from './screens/Dashboard.js';
import { GrammarBuilder } from './screens/GrammarBuilder.js';
import { GrammarStats } from './screens/GrammarStats.js';
import { GrammarTranslate } from './screens/GrammarTranslate.js';
import { Help } from './screens/Help.js';
import { History } from './screens/History.js';
import { Patterns } from './screens/Patterns.js';
import { Quiz } from './screens/Quiz.js';
import { SettingsScreen } from './screens/Settings.js';
import { Stats } from './screens/Stats.js';
import { Weak } from './screens/Weak.js';
import { Words } from './screens/Words.js';

export interface AppProps {
  app: AppContext;
}

interface QuizSession {
  /** berubah tiap sesi baru, supaya layar Quiz dibuat ulang (state bersih) */
  id: number;
  config: QuizConfig;
  questions: Question[];
}

interface LimitState {
  weak: number;
  history: number;
}

function useCliContext(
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
  reloadDeck: () => void,
  currentScreen: Screen,
): CliCtx {
  const { exit } = useApp();

  // Default quiz controls (no-op) - overridden by Quiz screen when active
  // Use useRef to make it mutable across re-renders
  const quizRef = React.useRef<QuizControls>({
    hint: () => null,
    skip: () => {},
    stop: () => {},
    pause: () => {},
    resume: () => {},
    isQuizActive: () => false,
    isPaused: () => false,
  });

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
      currentScreen,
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
    ],
  );
}

function useGlobalInput(
  screen: Screen,
  paletteOpen: boolean,
  capturing: boolean,
  setScreen: (screen: Screen) => void,
  setPaletteOpen: (open: boolean) => void,
) {
  useInput(
    (input, key) => {
      if (paletteOpen) return;
      if (capturing) {
        if (key.escape) setScreen('dashboard');
        return;
      }
      if (input === '/' || input === ':') {
        setPaletteOpen(true);
        return;
      }
      if (input === '?') {
        setScreen('help');
        return;
      }
      if (key.escape) {
        setScreen('dashboard');
      }
    },
    { isActive: screen !== 'quiz' },
  );
}

/** Layanan audio sesi ini, plus efek tik saat pindah layar (P3.2.2). Layar pertama tidak berbunyi. */
function useAudio(app: AppContext, _screen: Screen): AudioService {
  const audio = useMemo(() => createAudioService(app.db, app.dataDir, resolveHome()), [app.db, app.dataDir]);
  const navigated = useRef(false);
  useEffect(() => {
    if (!navigated.current) {
      navigated.current = true;
      return;
    }
    audio.playSfx('navigate');
  }, [audio]);
  return audio;
}

function renderScreen(
  screen: Screen,
  app: AppContext,
  vocab: ReturnType<typeof useVocabulary>,
  progress: ReturnType<typeof useProgress>,
  cards: ReturnType<typeof getCards>,
  wordsLesson: number | null,
  cardsVersion: number,
  session: QuizSession | null,
  grammarView: { params: GrammarParams; session: number },
  limit: LimitState,
  handleQuizFinish: (run: QuizRun, outcome: QuizOutcome) => void,
  startQuiz: (config: QuizConfig, questions: Question[]) => void,
  setScreen: (screen: Screen) => void,
  setCapturing: (capturing: boolean) => void,
  paletteOpen: boolean,
  log: string[],
  lessonCount: number,
  ctx: CliCtx,
  audio: AudioService,
) {
  return (
    <>
      {screen === 'dashboard' && (
        <Dashboard
          deck={vocab.deck}
          deckError={vocab.error}
          log={log}
          cardCount={cards.length}
          lessonCount={lessonCount}
          dueCount={progress.stats.dueCount(cards)}
        />
      )}
      {screen === 'help' && <Help />}
      {screen === 'words' && <Words db={app.db} lesson={wordsLesson} version={cardsVersion} active={!paletteOpen} />}
      {screen === 'stats' && <Stats progress={progress} cards={cards} />}
      {screen === 'settings' && <SettingsScreen db={app.db} />}
      {screen === 'weak' && <Weak progress={progress} cards={cards} limit={limit.weak} />}
      {screen === 'history' && <History db={app.db} limit={limit.history} />}
      {screen === 'quiz' && session && (
        <Quiz
          key={session.id}
          questions={session.questions}
          config={session.config}
          stats={progress.stats}
          onFinish={handleQuizFinish}
          onExit={() => setScreen('dashboard')}
          onRetry={(wrong) => startQuiz(session.config, retryQuestions(wrong, session.config))}
          ctx={ctx}
          audio={audio}
        />
      )}
      {screen === 'patterns' && <Patterns patterns={loadGrammar(app.db)} patternId={grammarView.params.patternId} />}
      {screen === 'build' && (
        <GrammarBuilder key={grammarView.session} db={app.db} patterns={loadGrammar(app.db)} params={grammarView.params} />
      )}
      {screen === 'translate' && (
        <GrammarTranslate
          key={grammarView.session}
          db={app.db}
          patterns={loadGrammar(app.db)}
          params={grammarView.params}
          setCapture={setCapturing}
          useCookedMode={grammarView.params.useCookedMode}
        />
      )}
      {screen === 'gstats' && <GrammarStats key={grammarView.session} db={app.db} patterns={loadGrammar(app.db)} />}
    </>
  );
}

function renderAppLayout(
  stdout: ReturnType<typeof useStdout>['stdout'],
  settings: ReturnType<typeof loadSettings>,
  cards: ReturnType<typeof getCards>,
  lessonCount: number,
  screen: Screen,
  app: AppContext,
  vocab: ReturnType<typeof useVocabulary>,
  progress: ReturnType<typeof useProgress>,
  wordsLesson: number | null,
  cardsVersion: number,
  session: QuizSession | null,
  grammarView: { params: GrammarParams; session: number },
  limit: LimitState,
  handleQuizFinish: (run: QuizRun, outcome: QuizOutcome) => void,
  startQuiz: (config: QuizConfig, questions: Question[]) => void,
  setScreen: (screen: Screen) => void,
  setCapturing: (capturing: boolean) => void,
  paletteOpen: boolean,
  log: string[],
  ctx: CliCtx,
  audio: AudioService,
  handleSubmit: (line: string) => void,
) {
  return (
    <Box flexDirection="column" height={stdout.rows}>
      <Header dataDir={settings.dataDir} cardCount={cards.length} lessonCount={lessonCount} settings={settings} />
      <Box flexDirection="column" flexGrow={1} overflow="hidden">
        {renderScreen(
          screen,
          app,
          vocab,
          progress,
          cards,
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
          log,
          lessonCount,
          ctx,
          audio,
        )}
        {paletteOpen && (
          <CommandPalette onSubmit={handleSubmit} onCancel={() => setPaletteOpen(false)} open={paletteOpen} ctx={ctx} />
        )}
      </Box>
      {screen !== 'dashboard' && (
        <Box paddingX={1} height={LOG_SLOT_LINES} flexShrink={0}>
          {log.length > 0 && <Text dimColor>{`› ${log[log.length - 1]}`}</Text>}
        </Box>
      )}
      <StatusBar cardCount={cards.length} lessonCount={lessonCount} dataDir={app.dataDir} settings={settings} />
    </Box>
  );
}

export function App({ app }: AppProps): React.JSX.Element {
  const [screen, setScreen] = useState<Screen>('dashboard');
  const [paletteOpen, setPaletteOpen] = useState(false);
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

  return renderAppLayout(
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
    log,
    ctx,
    audio,
    handleSubmit,
  );
}
