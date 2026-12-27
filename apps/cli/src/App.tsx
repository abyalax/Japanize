import { resolve } from 'node:path';
import { MouseProvider } from '@ink-tools/ink-mouse';
import type { Question, QuizConfig, QuizRun } from '@japanize/core';
import { getCards, importDeck, loadSettings, saveSettings } from '@japanize/database';
import { type QuizOutcome, useProgress, useVocabulary } from '@japanize/hooks';
import { PATHS, routeFromPath } from '@japanize/router';
import { useStdout } from 'ink';
import type React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { RouterProvider } from 'react-router';
import type { CliCtx, LastQuiz, Screen } from './command';
import { registry } from './command';
import { useAudio, useCliContext, useTerminalSize } from './hooks/index.js';
import { useRomajiShortcut } from './hooks/useRomajiShortcut.js';
import type { AppContext } from './lib/db.js';
import { sidebarWidthFor } from './lib/layout.js';
import { setTheme } from './lib/theme.js';
import { createLearn } from './onboarding/engine.js';
import { LearnHost } from './onboarding/host.js';
import { reportQuiz } from './onboarding/report.js';
import { createSessionStore } from './router/sessionStore.js';
import { type AppServices, ServicesContext } from './shell/services.js';
import { commandFor, createTranscript } from './shell/transcript.js';
import { type RouteOverrides, useAppRouter } from './shell/useAppRouter.js';
import { useRouteEffects } from './shell/useRouteEffects.js';
import { useShellKeys } from './shell/useShellKeys.js';
import { useViewportState } from './shell/useViewportState.js';

export interface AppProps {
  app: AppContext;
  /** test seam: replace single route modules */
  routes?: RouteOverrides;
  /** test seam: start on this path instead of the dashboard / onboarding */
  initialEntry?: string;
}

// biome-ignore lint/complexity/noExcessiveLinesPerFunction: <temporary>
export function App({ app, routes, initialEntry }: AppProps): React.JSX.Element {
  // Modul onboarding: engine + adapter konten + progres SQLite. Folder data dibaca lewat ref supaya /data ikut terlihat.
  const dataDirRef = useRef<string | null>(app.dataDir);
  const learnHost = useMemo(() => {
    const { engine, source } = createLearn({ db: app.db, dataDir: () => dataDirRef.current });
    return new LearnHost(engine, source);
  }, [app.db]);
  useSyncExternalStore(learnHost.subscribe, learnHost.getVersion);

  // Pengguna baru mendarat di pengantar; JAPANIZE_WELCOME=off mematikannya (mis. untuk tes).
  const [initialScreen] = useState<'learn' | 'dashboard'>(() =>
    process.env.JAPANIZE_WELCOME !== 'off' && learnHost.engine.state().name === 'welcome' ? 'learn' : 'dashboard',
  );
  const { router, navigator, location, screen, meta } = useAppRouter(initialEntry ?? PATHS[initialScreen], routes);
  const screenRef = useRef<Screen>(screen);
  screenRef.current = screen;
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [sidebarFocused, setSidebarFocused] = useState(false);
  const [capturing, setCapturing] = useState(false);
  // The dashboard palette is focused without this flag; true would block the onboarding screen's keys.
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [inputFocused, setInputFocused] = useState(false);
  const navigate = useCallback((destination: Screen) => navigator.go(destination), [navigator]);
  const { stdout } = useStdout();
  const [quizActive, setQuizActive] = useState(false);
  const rows = stdout.rows ?? 24;
  // First frame only; afterwards the viewport measures itself.
  const viewport = useViewportState(
    Math.max(1, rows - (meta.header === 'full' ? 12 : 6)),
    meta.keys === 'palette' ? 'top' : 'bottom',
  );
  const suggesting = useRef(false);
  const setSuggesting = useCallback((value: boolean) => {
    suggesting.current = value;
  }, []);
  const [transcript] = useState(createTranscript);
  useRouteEffects(router, learnHost, (to, left) => {
    transcript.commit(commandFor(routeFromPath(left.pathname), left.search));
    if (to === 'dashboard') viewport.toTop();
    else viewport.toBottom();
    setQuizActive(false);
    setCapturing(false);
    setSidebarFocused(false);
    setPaletteOpen(false);
  });
  const toggleSidebar = useCallback(() => {
    if (sidebarVisible) {
      setSidebarVisible(false);
      setSidebarFocused(false);
    } else {
      setSidebarVisible(true);
      setSidebarFocused(true);
    }
  }, [sidebarVisible]);
  const [log, setLog] = useState<string[]>([]);
  const [cardsVersion, setCardsVersion] = useState(0);
  const lastQuiz = useRef<LastQuiz | null>(null);
  const [sessions] = useState(createSessionStore);
  const [, forceUpdate] = useState({});

  // Re-render on terminal resize: AppShell derives every width/height from stdout.columns/rows.
  useTerminalSize();
  // dataDir disimpan sebagai state, bukan dibaca langsung dari app.dataDir: `app` (AppContext) hanya
  // diresolusi sekali oleh initContext() saat proses dimulai, jadi kalau dibiarkan sebagai field tetap
  // pada objeknya, perubahan folder data lewat /data atau /set dataDir di tengah sesi tidak akan pernah
  // terlihat oleh App — meski sudah tersimpan ke settings (DB) oleh changeSetting(). State ini yang
  // membuat AppContext "hidup" selama sesi berjalan, sinkron dengan apa yang baru saja diset pengguna.
  const [dataDir, setDataDir] = useState<string | null>(app.dataDir);
  dataDirRef.current = dataDir;
  const effectiveApp = useMemo(() => ({ ...app, dataDir }), [app, dataDir]);
  const vocab = useVocabulary(dataDir);
  const progress = useProgress(app.db);

  // cardsVersion ikut jadi dependency: reloadDeck() (dipanggil setelah /data atau /set dataDir) menaikkan
  // cardsVersion, jadi Settings/Header yang menampilkan settings.dataDir ikut termuat ulang juga.
  const [settingsVersion, setSettingsVersion] = useState(0);
  // location.key ikut jadi dependency: /set mengubah settings di DB, dan pindah layar membacanya ulang.
  // biome-ignore lint/correctness/useExhaustiveDependencies: <see above>
  const settings = useMemo(() => loadSettings(app.db), [app.db, cardsVersion, settingsVersion, location.key]);
  const toggleHideRomaji = useCallback(() => {
    const current = loadSettings(app.db);
    saveSettings(app.db, { ...current, hideRomaji: !current.hideRomaji });
    setSettingsVersion((v) => v + 1);
  }, [app.db]);
  useRomajiShortcut(toggleHideRomaji);
  const audio = useAudio(effectiveApp, screen);

  // Apply theme from settings on mount and when settings change
  useEffect(() => {
    setTheme(settings.theme);
  }, [settings.theme]);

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
      navigator.go('quiz', { session: sessions.addQuiz(config, questions) });
      setPaletteOpen(false);
    },
    [navigator, sessions],
  );

  const openGrammar = useCallback<CliCtx['openGrammar']>(
    (target, { useCookedMode, ...params } = {}) => {
      navigator.go(target, { ...params, session: sessions.addGrammar(useCookedMode) });
    },
    [navigator, sessions],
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

  const ctx = useCliContext({
    app: effectiveApp,
    vocab,
    progress,
    navigator,
    setScreen: navigate,
    setLog,
    openGrammar,
    setCardsVersion,
    startQuiz,
    lastQuiz,
    reloadDeck,
    currentScreen: screen,
    learn: learnHost,
    forceUpdate: () => forceUpdate({}),
  });

  const ctxRef = useRef<CliCtx>(ctx);
  ctxRef.current = ctx;

  // Sambungkan host onboarding ke registry (menjalankan perintah launch) dan ke navigasi/log aplikasi.
  useEffect(() => {
    learnHost.attach({
      run: (line) => registry.dispatch(ctxRef.current, line),
      navigate: () => navigate('learn'),
      log: (message) => setLog((prev) => [...prev, message]),
    });
  }, [learnHost, navigate]);

  // Deck diimpor ulang / folder data diganti / kata berubah: daftar unit harus dihitung ulang.
  // biome-ignore lint/correctness/useExhaustiveDependencies: <cardsVersion dan dataDir sengaja jadi pemicu>
  useEffect(() => {
    learnHost.invalidate();
  }, [learnHost, cardsVersion, dataDir]);

  const handleSubmit = useCallback(
    async (line: string) => {
      setPaletteOpen(false);
      const run = (text: string) =>
        registry.dispatch(ctx, text).catch((err: Error) => setLog((prev) => [...prev, `Error: ${err.message}`]));
      if (line.trim() === '/' || line.trim() === '') {
        // Enter pada prompt kosong di dashboard = jalankan langkah belajar berikutnya.
        if (screenRef.current === 'dashboard') await run('/learn');
        return;
      }
      await run(line);
    },
    [ctx],
  );

  const handleQuizFinish = useCallback(
    (run: QuizRun, outcome: QuizOutcome) => {
      progress.recordSession(run, outcome.summary);
      lastQuiz.current = { wrong: run.wrongQuestions(), config: run.config };
      reportQuiz(learnHost, run);
    },
    [progress, learnHost],
  );

  const blurSidebar = useCallback(() => setSidebarFocused(false), []);
  useShellKeys({
    meta,
    navigator,
    paletteOpen,
    setPaletteOpen,
    capturing,
    inputFocused,
    sidebarFocused,
    blurSidebar,
    toggleSidebar,
    quizActive,
    isSuggesting: () => suggesting.current,
    viewport,
  });

  const columns = stdout.columns ?? 80;
  const sidebarWidth = sidebarWidthFor(columns);
  const services: AppServices = {
    screen,
    meta,
    stdout,
    settings,
    app: effectiveApp,
    vocab,
    progress,
    cards,
    lessonCount,
    cardsVersion,
    sessions,
    contentWidth: Math.max(1, columns - (sidebarVisible ? sidebarWidth : 0)),
    sidebarWidth,
    sidebarVisible,
    // While the sidebar has focus, keys belong to it and not to the palette or the screen.
    sidebarActive: sidebarVisible && sidebarFocused && meta.keys !== 'screen',
    blurSidebar,
    paletteOpen,
    setPaletteOpen,
    setScreen: navigate,
    setCapturing,
    setInputFocused,
    handleSubmit,
    viewport,
    transcript,
    setSuggesting,
    quizActive,
    setQuizActive,
    handleQuizFinish,
    startQuiz,
    learnHost,
    log,
    ctx,
    audio,
  };

  return (
    <MouseProvider>
      <ServicesContext.Provider value={services}>
        <RouterProvider router={router} useTransitions={false} onError={() => {}} />
      </ServicesContext.Provider>
    </MouseProvider>
  );
}
