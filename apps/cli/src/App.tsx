import { resolve } from 'node:path';
import { MouseProvider } from '@ink-tools/ink-mouse';
import type { Question, QuizConfig, QuizRun } from '@japanize/core';
import { getCards, importDeck, loadSettings, saveSettings } from '@japanize/database';
import { type QuizOutcome, useProgress, useVocabulary } from '@japanize/hooks';
import { useStdout } from 'ink';
import type React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { CliCtx, LastQuiz, Screen } from './command';
import { registry } from './command';
import { useAudio, useCliContext, useGlobalInput, useTerminalSize } from './hooks/index.js';
import { useRomajiShortcut } from './hooks/useRomajiShortcut.js';
import type { AppContext } from './lib/db.js';
import type { GrammarParams } from './lib/grammar.js';
import { ApplicationRouter } from './lib/router.js';
import { setTheme } from './lib/theme.js';
import { createLearn } from './onboarding/engine.js';
import { LearnHost } from './onboarding/host.js';
import { reportQuiz } from './onboarding/report.js';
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

/** Layar sesi latihan: meninggalkannya menutup sesi yang tertaut ke unit belajar (lihat LearnHost.settle). */
const SESSION_SCREENS: ReadonlySet<Screen> = new Set<Screen>(['quiz', 'build', 'translate', 'pola']);

// biome-ignore lint/complexity/noExcessiveLinesPerFunction: <temporary>
export function App({ app }: AppProps): React.JSX.Element {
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
  const [screen, setScreen] = useState<Screen>(initialScreen);
  const screenRef = useRef<Screen>(screen);
  screenRef.current = screen;
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [sidebarFocused, setSidebarFocused] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(true);
  const [inputFocused, setInputFocused] = useState(false);
  const router = useRef(new ApplicationRouter(initialScreen));
  const navigate = useCallback(
    (destination: Screen) => {
      let target = destination;
      // Keluar dari layar sesi yang tertaut ke unit belajar: tutup sesinya; Esc/Enter dari ringkasan kembali ke Learn.
      if (learnHost.link && SESSION_SCREENS.has(screenRef.current)) {
        learnHost.settle();
        if (destination === 'dashboard') target = 'learn';
      } else if (target === 'learn' && !learnHost.link && learnHost.engine.state().name === 'running') {
        learnHost.settle();
      }
      const resolved = router.current.navigate(target);
      setCapturing(false);
      setSidebarFocused(false);
      setPaletteOpen(false);
      setScreen(resolved.route);
    },
    [learnHost],
  );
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
  const [, forceUpdate] = useState({});

  const { stdout } = useStdout();
  // Re-render on terminal resize: RenderAppLayout derives every width/height from stdout.columns/rows.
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
  // biome-ignore lint/correctness/useExhaustiveDependencies: <see above>
  const [settingsVersion, setSettingsVersion] = useState(0);
  // screen ikut jadi dependency: /set mengubah settings di DB, dan pindah layar membacanya ulang.
  // biome-ignore lint/correctness/useExhaustiveDependencies: <see above>
  const settings = useMemo(() => loadSettings(app.db), [app.db, cardsVersion, settingsVersion, screen]);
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
    learnHost,
    () => forceUpdate({}),
  );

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
    inputFocused,
  );

  return (
    <MouseProvider>
      {RenderAppLayout({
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
        learnHost,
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
        setInputFocused,
      })}
    </MouseProvider>
  );
}
