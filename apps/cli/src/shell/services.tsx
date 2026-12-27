import type { Question, QuizConfig, QuizRun } from '@japanize/core';
import type { getCards, loadSettings } from '@japanize/database';
import type { QuizOutcome, useProgress, useVocabulary } from '@japanize/hooks';
import type { useStdout } from 'ink';
import { createContext, useContext } from 'react';
import type { CliCtx, Screen } from '../commands/types.js';
import type { LearnHost } from '../features/onboarding/host.js';
import type { SessionStore } from '../router/sessionStore.js';
import type { TuiMeta } from '../router/types.js';
import type { AudioService } from '../shared/lib/audio.js';
import type { AppContext } from '../shared/lib/db.js';
import type { Transcript } from './transcript.js';
import type { Viewport } from './useViewportState.js';

/** Everything the shell and the route modules need from App. Route params are read from the URL instead. */
export interface AppServices {
  screen: Screen;
  meta: TuiMeta;
  stdout: ReturnType<typeof useStdout>['stdout'];
  settings: ReturnType<typeof loadSettings>;
  app: AppContext;
  vocab: ReturnType<typeof useVocabulary>;
  progress: ReturnType<typeof useProgress>;
  cards: ReturnType<typeof getCards>;
  lessonCount: number;
  cardsVersion: number;
  sessions: SessionStore;
  contentWidth: number;
  sidebarWidth: number;
  sidebarVisible: boolean;
  /** the sidebar has focus, so keys belong to it */
  sidebarActive: boolean;
  blurSidebar: () => void;
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
  setScreen: (screen: Screen) => void;
  setCapturing: (capturing: boolean) => void;
  setInputFocused: (focused: boolean) => void;
  handleSubmit: (line: string) => void;
  viewport: Viewport;
  transcript: Transcript;
  setSuggesting: (suggesting: boolean) => void;
  quizActive: boolean;
  setQuizActive: (active: boolean) => void;
  handleQuizFinish: (run: QuizRun, outcome: QuizOutcome) => void;
  startQuiz: (config: QuizConfig, questions: Question[]) => void;
  learnHost: LearnHost;
  log: string[];
  ctx: CliCtx;
  audio: AudioService;
}

export const ServicesContext = createContext<AppServices | null>(null);

export function useServices(): AppServices {
  const services = useContext(ServicesContext);
  if (!services) throw new Error('useServices() dipakai di luar ServicesContext');
  return services;
}
