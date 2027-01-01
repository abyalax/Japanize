import type { Direction, Locale, Mode, Theme } from '../types/index.js';

export const DIRECTIONS: readonly Direction[] = ['id-ja', 'ja-id', 'mixed'];
export const MODES: readonly Mode[] = ['type', 'choice', 'flash'];
export const THEMES: readonly Theme[] = ['default', 'colorize', 'agentic'];
export const LOCALES: readonly Locale[] = ['id', 'en'];

export const DIRECTION_LABEL: Record<Direction, string> = {
  'id-ja': 'Indonesia \u2192 Jepang',
  'ja-id': 'Jepang \u2192 Indonesia',
  mixed: 'Campur',
};

export const MODE_LABEL: Record<Mode, string> = {
  type: 'ketik',
  choice: 'pilihan ganda',
  flash: 'flashcard',
};

export const THEME_LABEL: Record<Theme, string> = {
  default: 'Default',
  colorize: 'Colorize',
  agentic: 'Agentic',
};

export const LOCALE_LABEL: Record<Locale, string> = {
  id: 'Indonesia',
  en: 'English',
};

/** Nama folder/variabel lingkungan default, analog ~/.kosakata di versi Python. */
export const APP_NAME = 'japanize';
export const ENV_DATA = 'JAPANIZE_DATA';
export const ENV_HOME = 'JAPANIZE_HOME';
