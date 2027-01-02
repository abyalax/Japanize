import type { Theme } from '@japanize/shared';
import type { CliCtx, GrammarScreen } from '../../commands';
import type { StatsRequest } from '../../commands/types';
import type { LearnIntent } from '../../features/onboarding/host';
import type { GrammarParams } from '../../shared/lib/grammar';

/** Apa yang diminta handler selama satu perintah (layar yang akan dibuka di mode interaktif). */
export interface Captured {
  screen: 'help' | 'dashboard' | null;
  grammar: { screen: GrammarScreen; params: GrammarParams } | null;
  quiz: { config: Parameters<CliCtx['startQuiz']>[0]; questions: Parameters<CliCtx['startQuiz']>[1] } | null;
  words: { lesson: number | null } | null;
  stats: StatsRequest | null;
  settings: boolean;
  weak: { limit: number } | null;
  listening: { lesson?: number } | null;
  history: { limit: number } | null;
  learn: LearnIntent | null;
  exit: boolean;
  theme?: Theme;
}

export const emptyCaptured = (): Captured => ({
  screen: null,
  grammar: null,
  quiz: null,
  words: null,
  stats: null,
  settings: false,
  weak: null,
  listening: null,
  history: null,
  learn: null,
  exit: false,
});
