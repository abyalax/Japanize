import { routeFromPath } from '@japanize/router';
import { useStdout, useWindowSize } from 'ink';
import { useCallback, useRef, useState } from 'react';
import type { Screen } from '../../commands/types';
import type { LearnHost } from '../../features/onboarding/host';
import { getLastFrameLines } from '../../shared/lib/frameStdout.js';
import { sidebarWidthFor } from '../../shared/lib/layout';
import { commandFor, createTranscript } from '../../shell/transcript';
import type { useAppRouter } from '../../shell/useAppRouter';
import { useRouteEffects } from '../../shell/useRouteEffects';
import { useShellKeys } from '../../shell/useShellKeys';
import { useViewportState } from '../../shell/useViewportState';
import { useTerminalSize } from '../useTerminalSize';

interface UseAppShellOptions {
  router: ReturnType<typeof useAppRouter>['router'];
  navigator: ReturnType<typeof useAppRouter>['navigator'];
  screen: Screen;
  meta: ReturnType<typeof useAppRouter>['meta'];
  learnHost: LearnHost;
}

export function useAppShell({ router, navigator, screen, meta, learnHost }: UseAppShellOptions) {
  const screenRef = useRef<Screen>(screen);
  screenRef.current = screen;

  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [sidebarFocused, setSidebarFocused] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [inputFocused, setInputFocused] = useState(false);
  const [quizActive, setQuizActive] = useState(false);
  const [transcript] = useState(createTranscript);

  const { stdout } = useStdout();
  const { columns, rows } = useWindowSize();
  const viewport = useViewportState(
    Math.max(1, rows - (meta.header === 'full' ? 12 : 6)),
    meta.keys === 'palette' ? 'top' : 'bottom',
  );

  const suggesting = useRef(false);
  const setSuggesting = useCallback((value: boolean) => {
    suggesting.current = value;
  }, []);

  useTerminalSize();

  useRouteEffects(router, learnHost, (to, left) => {
    transcript.commit(commandFor(routeFromPath(left.pathname), left.search), new Date(), getLastFrameLines());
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

  const blurSidebar = useCallback(() => setSidebarFocused(false), []);
  const navigate = useCallback((destination: Screen) => navigator.go(destination), [navigator]);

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

  const sidebarWidth = sidebarWidthFor(columns);

  return {
    screenRef,
    navigate,
    sidebarVisible,
    setSidebarVisible,
    sidebarFocused,
    setSidebarFocused,
    capturing,
    setCapturing,
    paletteOpen,
    setPaletteOpen,
    inputFocused,
    setInputFocused,
    quizActive,
    setQuizActive,
    stdout,
    columns,
    rows,
    viewport,
    suggesting,
    setSuggesting,
    transcript,
    toggleSidebar,
    blurSidebar,
    sidebarWidth,
  };
}
