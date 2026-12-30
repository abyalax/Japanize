import { MouseProvider } from '@ink-tools/ink-mouse';
import { PATHS } from '@japanize/router';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { RouterProvider } from 'react-router';
import { type CliCtx, type LastQuiz, registry } from '../commands';
import { useAudio, useCliContext } from '../hooks';
import { createAppServices } from '../hooks/app/createAppServices';
import { useAppActions } from '../hooks/app/useAppActions';
import { useAppData } from '../hooks/app/useAppData';
import { useAppLearning } from '../hooks/app/useAppLearning';
import { useAppShell } from '../hooks/app/useAppShell';
import { useRomajiShortcut } from '../hooks/useRomajiShortcut';
import { createSessionStore } from '../router/sessionStore';
import type { AppContext } from '../shared/lib/db';
import { setTheme } from '../shared/lib/theme';
import { ServicesContext } from '../shell/services';
import { type RouteOverrides, useAppRouter } from '../shell/useAppRouter';

export interface AppProps {
  app: AppContext;
  /** test seam: replace single route modules */
  routes?: RouteOverrides;
  /** test seam: start on this path instead of the dashboard / onboarding */
  initialEntry?: string;
}

export function App({ app, routes, initialEntry }: AppProps): React.JSX.Element {
  const { learnHost, dataDirRef, initialScreen } = useAppLearning(app);
  const { router, navigator, location, screen, meta } = useAppRouter(initialEntry ?? PATHS[initialScreen], routes);

  const shell = useAppShell({ router, navigator, screen, meta, learnHost });
  const data = useAppData({ app, dataDirRef, locationKey: location.key });

  const [log, setLog] = useState<string[]>([]);
  const [sessions] = useState(createSessionStore);
  const lastQuiz = useRef<LastQuiz | null>(null);
  const [, forceUpdate] = useState({});
  const ctxRef = useRef<CliCtx | null>(null);

  useEffect(() => {
    setTheme(data.settings.theme);
  }, [data.settings.theme]);

  useRomajiShortcut(data.toggleHideRomaji);
  const audio = useAudio(data.effectiveApp, screen);

  const actions = useAppActions({
    navigator,
    sessions,
    progress: data.progress,
    learnHost,
    screenRef: shell.screenRef,
    ctxRef,
    lastQuiz,
    setPaletteOpen: shell.setPaletteOpen,
    setLog,
  });

  const ctx = useCliContext({
    app: data.effectiveApp,
    vocab: data.vocab,
    progress: data.progress,
    navigator,
    setScreen: shell.navigate,
    setLog,
    openGrammar: actions.openGrammar,
    setCardsVersion: data.setCardsVersion,
    startQuiz: actions.startQuiz,
    lastQuiz,
    reloadDeck: data.reloadDeck,
    currentScreen: screen,
    learn: learnHost,
    forceUpdate: () => forceUpdate({}),
  });
  ctxRef.current = ctx;

  // Attach onboarding commands to the latest CLI context without reattaching on every render.
  useEffect(() => {
    learnHost.attach({
      run: async (line) => {
        const ctx = ctxRef.current;
        if (!ctx) return;
        await registry.dispatch(ctx, line);
      },
      navigate: () => navigator.go('learn'),
      log: (message) => setLog((previous) => [...previous, message]),
    });
  }, [learnHost, navigator]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: <Deck imports and data-directory changes invalidate the onboarding content cache.>
  useEffect(() => {
    learnHost.invalidate();
  }, [learnHost, data.cardsVersion, data.dataDir]);

  const services = createAppServices({
    screen,
    meta,
    stdout: shell.stdout,
    settings: data.settings,
    app: data.effectiveApp,
    vocab: data.vocab,
    progress: data.progress,
    cards: data.cards,
    lessonCount: data.lessonCount,
    cardsVersion: data.cardsVersion,
    sessions,
    columns: shell.columns,
    sidebarWidth: shell.sidebarWidth,
    sidebarVisible: shell.sidebarVisible,
    sidebarFocused: shell.sidebarFocused,
    blurSidebar: shell.blurSidebar,
    paletteOpen: shell.paletteOpen,
    setPaletteOpen: shell.setPaletteOpen,
    setScreen: shell.navigate,
    setCapturing: shell.setCapturing,
    setInputFocused: shell.setInputFocused,
    handleSubmit: actions.handleSubmit,
    viewport: shell.viewport,
    transcript: shell.transcript,
    setSuggesting: shell.setSuggesting,
    quizActive: shell.quizActive,
    setQuizActive: shell.setQuizActive,
    handleQuizFinish: actions.handleQuizFinish,
    startQuiz: actions.startQuiz,
    learnHost,
    log,
    ctx,
    audio,
  });

  return (
    <MouseProvider>
      <ServicesContext.Provider value={services}>
        <RouterProvider router={router} useTransitions={false} onError={() => {}} />
      </ServicesContext.Provider>
    </MouseProvider>
  );
}
