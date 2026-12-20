import { resolve } from 'node:path';
import type { Question, QuizConfig, QuizRun } from '@japanize/core';
import { getCards, importDeck, loadSettings } from '@japanize/database';
import { type QuizOutcome, useProgress, useVocabulary } from '@japanize/hooks';
import { useStdout } from 'ink';
import type React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type LastQuiz, registry, type Screen } from './command';
import { useAudio, useCliContext, useGlobalInput, useTerminalSize } from './hooks/index.js';
import type { AppContext } from './lib/db.js';
import type { GrammarParams } from './lib/grammar.js';
import { ApplicationRouter } from './lib/router.js';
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

// biome-ignore lint/complexity/noExcessiveLinesPerFunction: <temporary>
export function App({ app }: AppProps): React.JSX.Element {
  const [screen, setScreen] = useState<Screen>('dashboard');
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [sidebarFocused, setSidebarFocused] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const router = useRef(new ApplicationRouter());
  const navigate = useCallback((destination: Screen) => {
    const resolved = router.current.navigate(destination);
    setCapturing(false);
    setSidebarFocused(false);
    setScreen(resolved.route);
  }, []);
  const toggleSidebar = useCallback(() => {
    if (sidebarVisible) {
      setSidebarVisible(false);
      setSidebarFocused(false);
    } else {
      setSidebarVisible(true);
      setSidebarFocused(true);
    }
  }, [sidebarVisible]);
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

  const { stdout } = useStdout();
  // Re-render on terminal resize: RenderAppLayout derives every width/height from stdout.columns/rows.
  useTerminalSize();
  // dataDir disimpan sebagai state, bukan dibaca langsung dari app.dataDir: `app` (AppContext) hanya
  // diresolusi sekali oleh initContext() saat proses dimulai, jadi kalau dibiarkan sebagai field tetap
  // pada objeknya, perubahan folder data lewat /data atau /set dataDir di tengah sesi tidak akan pernah
  // terlihat oleh App — meski sudah tersimpan ke settings (DB) oleh changeSetting(). State ini yang
  // membuat AppContext "hidup" selama sesi berjalan, sinkron dengan apa yang baru saja diset pengguna.
  const [dataDir, setDataDir] = useState<string | null>(app.dataDir);
  const effectiveApp = useMemo(() => ({ ...app, dataDir }), [app, dataDir]);
  const vocab = useVocabulary(dataDir);
  const progress = useProgress(app.db);

  // cardsVersion ikut jadi dependency: reloadDeck() (dipanggil setelah /data atau /set dataDir) menaikkan
  // cardsVersion, jadi Settings/Header yang menampilkan settings.dataDir ikut termuat ulang juga.
  // biome-ignore lint/correctness/useExhaustiveDependencies: <see above>
  const settings = useMemo(() => loadSettings(app.db), [app.db, cardsVersion]);
  const audio = useAudio(effectiveApp, screen);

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

  const startQuiz = useCallback(
    (config: QuizConfig, questions: Question[]) => {
      sessionCounter.current += 1;
      setSession({ id: sessionCounter.current, config, questions });
      navigate('quiz');
      setPaletteOpen(false);
    },
    [navigate],
  );

  const reloadDeck = useCallback(
    (dir?: string) => {
      if (dir) setDataDir(resolve(dir));
      imported.current = false;
      setCardsVersion((v) => v + 1);
      progress.refresh();
    },
    [progress],
  );

  const ctx = useCliContext(
    effectiveApp,
    vocab,
    progress,
    navigate,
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

  useGlobalInput(
    screen,
    paletteOpen,
    capturing,
    navigate,
    setPaletteOpen,
    () => navigate(router.current.back()),
    () => navigate(router.current.forward()),
    toggleSidebar,
    sidebarFocused,
    () => setSidebarFocused(false),
  );

  return RenderAppLayout({
    stdout,
    settings,
    cards,
    lessonCount,
    screen,
    app: effectiveApp,
    vocab,
    progress,
    wordsLesson,
    cardsVersion,
    session,
    grammarView,
    limit,
    handleQuizFinish,
    startQuiz,
    setScreen: navigate,
    sidebarVisible,
    sidebarFocused,
    blurSidebar: () => setSidebarFocused(false),
    setCapturing,
    paletteOpen,
    setPaletteOpen,
    log,
    ctx,
    audio,
    handleSubmit,
  });
}
