/**
 * Centralized CLI color system.
 *
 * Change colors in PALETTE only. Semantic tokens, Ink props, typography, and
 * prompt-style strings are derived from that source.
 *
 * Ink components should consume the HEX values exported by PALETTE/semantic.
 */

import type { Theme } from '@japanize/shared';

export const THEMES = {
  colorize: {
    // Brand and status
    accent: '#2ea0e6',
    ok: '#38a852',
    err: '#a33333',
    warn: '#8f8f2e',

    // Content
    muted: '#7a7a7a',
    foreground: '#d4d4d4',
    secondary: '#9e9e9e',
    japanese: '#1a4dd9',
    indonesian: '#9e9e9e',
    translation: '#2ea0e6',

    // Surfaces and navigation
    terminalBg: '#0c0c0c',
    surface: '#161616',
    surfaceHover: '#1f1f1f',
    bar: '#121212',
    menu: '#161616',
    menuSelected: '#1a4dd9',
    menuText: '#d4d4d4',
    menuSelectedText: '#ffffff',

    // Color
    orange: '#b56e28',
    green: '#3a7a3a',
    white: '#ffffff',
    gold: '#9a9a33',

    // Gradient
    gradientStart: '#04616d',
    gradientEnd: '#32ebf8',
  } as const,
  agentic: {
    // Brand and status
    accent: '#66a3e0',
    ok: '#5fb865',
    err: '#d96b6b',
    warn: '#d4a048',

    // Content
    muted: '#737373',
    foreground: '#d8d8d8',
    secondary: '#9a9a9a',
    japanese: '#a855a8',
    indonesian: '#9a9a9a',
    translation: '#66a3e0',

    // Surfaces and navigation
    terminalBg: '#0b0b0b',
    surface: '#1f1f1f',
    surfaceHover: '#292929',
    bar: '#141414',
    menu: '#1a1a1a',
    menuSelected: '#2e2e2e',
    menuText: '#d8d8d8',
    menuSelectedText: '#ffffff',

    // Color
    orange: '#d48a48',
    green: '#5fb865',
    white: '#ffffff',
    gold: '#d4a048',

    // Gradient
    gradientStart: '#04616d',
    gradientEnd: '#32ebf8',
  } as const,
  default: {
    // Brand and status
    accent: '#7aa2f7',
    ok: '#9ece6a',
    err: '#f7768e',
    warn: '#e0af68',

    // Content
    muted: '#7f86a8',
    foreground: '#c0caf5',
    secondary: '#9aa5ce',
    japanese: '#bb9af7',
    indonesian: '#9aa5ce',
    translation: '#7dcfff',

    // Surfaces and navigation
    terminalBg: '#131313',
    surface: '#24283b',
    surfaceHover: '#25293c',
    bar: '#1f2335',
    menu: '#24283b',
    menuSelected: '#3d59a1',
    menuText: '#c0caf5',
    menuSelectedText: '#ffffff',

    // Color
    orange: '#f28501',
    green: '#00cc69',
    white: '#fff',
    gold: '#e0af68',

    // Gradient
    gradientStart: '#04616d',
    gradientEnd: '#32ebf8',
  } as const,
} as const;

export const PALETTE_COLORIZE = THEMES.colorize;
export const PALETTE_AGENTIC = THEMES.agentic;

let currentTheme: Theme = 'default';

/**
 * Set the active theme.
 */
export function setTheme(theme: Theme): void {
  currentTheme = theme;
}

/**
 * Get the current active theme.
 */
export function getTheme(): Theme {
  return currentTheme;
}

/**
 * Source of truth for every color used by the CLI.
 * Add or change theme colors here; avoid hard-coded colors elsewhere.
 * Returns the current active theme's palette.
 */
export function getPalette(): Readonly<(typeof THEMES)[keyof typeof THEMES]> {
  return THEMES[currentTheme];
}

// Backward compatibility: export PALETTE as the current theme
export const PALETTE = new Proxy({} as typeof THEMES.default, {
  get(_target, prop: string) {
    return getPalette()[prop as keyof typeof THEMES.default];
  },
});

export type PaletteRole = keyof typeof THEMES.default;
export type HexColor = `#${string}`;

/** Semantic aliases used by UI components. Values always resolve to PALETTE. */
export const semantic = new Proxy({} as Record<string, string>, {
  get(_target, prop: string) {
    const palette = getPalette();
    const mapping: Record<string, keyof typeof palette> = {
      accent: 'accent',
      border: 'accent',
      command: 'warn',
      japanese: 'japanese',
      translation: 'translation',
      metadata: 'secondary',
      inactive: 'muted',
      foreground: 'foreground',
      surface: 'surface',
      surfaceHover: 'surfaceHover',
      ok: 'ok',
      err: 'err',
      warn: 'warn',
    };
    return palette[mapping[prop] || (prop as keyof typeof palette)];
  },
});

/**
 * Backward-compatible names used by existing components.
 * Keep these aliases; update their values through PALETTE above.
 */
export const colors = new Proxy({} as Record<string, string>, {
  get(_target, prop: string) {
    const palette = getPalette();
    const mapping: Record<string, keyof typeof palette> = {
      terminalBg: 'terminalBg',
      surface: 'surface',
      surfaceHover: 'surfaceHover',
      lavender: 'japanese',
      cyan: 'translation',
      gold: 'warn',
      foreground: 'foreground',
      secondary: 'secondary',
      muted: 'muted',
    };
    return palette[mapping[prop] || (prop as keyof typeof palette)];
  },
});

/** Convert a HEX color to its nearest ANSI 256-color cube entry. */
export function hexToAnsi256(hex: string): number {
  const normalized = hex.startsWith('#') ? hex.slice(1) : hex;

  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
    throw new Error(`Invalid HEX color: "${hex}". Expected #RRGGBB.`);
  }

  const r = Number.parseInt(normalized.slice(0, 2), 16);
  const g = Number.parseInt(normalized.slice(2, 4), 16);
  const b = Number.parseInt(normalized.slice(4, 6), 16);

  // Round to the nearest level in the 6x6x6 ANSI color cube.
  const r6 = Math.round((r / 255) * 5);
  const g6 = Math.round((g / 255) * 5);
  const b6 = Math.round((b / 255) * 5);

  return 16 + 36 * r6 + 6 * g6 + b6;
}

/** ANSI 256-color equivalents, derived from current PALETTE. */
export function getAnsi256Colors() {
  const palette = getPalette();
  return {
    accent: hexToAnsi256(palette.accent),
    ok: hexToAnsi256(palette.ok),
    err: hexToAnsi256(palette.err),
    warn: hexToAnsi256(palette.warn),
    muted: hexToAnsi256(palette.muted),
    foreground: hexToAnsi256(palette.foreground),
    secondary: hexToAnsi256(palette.secondary),
    japanese: hexToAnsi256(palette.japanese),
    translation: hexToAnsi256(palette.translation),
    terminalBg: hexToAnsi256(palette.terminalBg),
    surface: hexToAnsi256(palette.surface),
    surfaceHover: hexToAnsi256(palette.surfaceHover),
    bar: hexToAnsi256(palette.bar),
    menu: hexToAnsi256(palette.menu),
    menuSelected: hexToAnsi256(palette.menuSelected),
    menuText: hexToAnsi256(palette.menuText),
    menuSelectedText: hexToAnsi256(palette.menuSelectedText),
  } as const;
}

export type AnsiColorRole = keyof ReturnType<typeof getAnsi256Colors>;

/** ANSI foreground escape sequence for a palette role. */
export function getAnsiColor(role: AnsiColorRole): string {
  const colors = getAnsi256Colors();
  return `\x1b[38;5;${colors[role]}m`;
}

/** ANSI background escape sequence for a palette role. */
export function getAnsiBackgroundColor(role: AnsiColorRole): string {
  const colors = getAnsi256Colors();
  return `\x1b[48;5;${colors[role]}m`;
}

/** Prompt-toolkit-compatible style strings, retained for reference/migration. */
export function getPTStyle() {
  const palette = getPalette();
  return {
    prompt: `bold ${palette.accent}`,
    'prompt.label': palette.muted,
    placeholder: `${palette.muted} italic`,
    'bottom-toolbar': `bg:${palette.bar} ${palette.muted} noreverse`,
    'bottom-toolbar.text': `bg:${palette.bar} ${palette.muted} noreverse`,
    'completion-menu.completion': `bg:${palette.menu} ${palette.menuText}`,
    'completion-menu.completion.current': `bg:${palette.menuSelected} ${palette.menuSelectedText}`,
    'completion-menu.meta.completion': `bg:${palette.menu} ${palette.accent}`,
    'completion-menu.meta.completion.current': `bg:${palette.menuSelected} ${palette.menuSelectedText}`,
    'auto-suggestion': palette.muted,
  } as const;
}

/** Semantic style strings for consumers that use the legacy THEME API. */
export function getThemeStyleObj() {
  const palette = getPalette();
  return {
    accent: `bold ${palette.accent}`,
    ok: `bold ${palette.ok}`,
    err: `bold ${palette.err}`,
    warn: palette.warn,
    muted: palette.muted,
    ja: `bold ${palette.japanese}`,
    idn: `bold ${palette.translation}`,
    key: `bold ${palette.warn}`,
    title: `bold ${palette.accent}`,
  } as const;
}

export type ThemeRole = keyof ReturnType<typeof getThemeStyleObj>;

/** Border styles are structural tokens, not colors. */
export const borderStyle = {
  single: 'single',
  double: 'double',
  round: 'round',
  bold: 'bold',
} as const;

/** Typography hierarchy; all colors come from the centralized palette. */
export function getTypography() {
  const palette = getPalette();
  return {
    appTitle: { bold: true, color: palette.translation },
    sectionHeading: { bold: true, color: palette.translation },
    japanese: { bold: false, color: palette.japanese },
    translation: { bold: false, color: palette.translation },
    command: { bold: true, color: palette.gold },
    description: { bold: false, color: palette.foreground },
    metadata: { bold: false, color: palette.secondary },
    hint: { bold: false, color: palette.muted },
    ok: { bold: true, color: palette.ok },
    err: { bold: true, color: palette.err },
    warn: { bold: false, color: palette.warn },
  } as const;
}

// Backward compatibility: export typography as the current theme
export const typography = new Proxy({} as ReturnType<typeof getTypography>, {
  get(_target, prop: string) {
    return getTypography()[prop as keyof ReturnType<typeof getTypography>];
  },
});

/** Get the HEX value for a semantic role. */
export function getSemanticColor(role: string): string {
  return semantic[role];
}

export function getThemeStyle(role: ThemeRole): string {
  const themeObj = getThemeStyleObj();
  return themeObj[role];
}

export function getPaletteColor(role: PaletteRole): string {
  const palette = getPalette();
  return palette[role];
}
