/**
 * Centralized CLI color system.
 *
 * Change colors in PALETTE only. Semantic tokens, Ink props, Chalk styles,
 * typography, and prompt-style strings are derived from that source.
 *
 * Ink components should consume the HEX values exported by PALETTE/semantic.
 * Use colorize() or chalkColors when styling a text string with Chalk.
 */

import chalk from 'chalk';

/**
 * Source of truth for every color used by the CLI.
 * Add or change theme colors here; avoid hard-coded colors elsewhere.
 */
export const PALETTE = {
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
} as const;

export type PaletteRole = keyof typeof PALETTE;
export type HexColor = `#${string}`;

/** Semantic aliases used by UI components. Values always resolve to PALETTE. */
export const semantic = {
  accent: PALETTE.accent,
  border: PALETTE.accent,
  command: PALETTE.warn,
  japanese: PALETTE.japanese,
  translation: PALETTE.translation,
  metadata: PALETTE.secondary,
  inactive: PALETTE.muted,
  foreground: PALETTE.foreground,
  surface: PALETTE.surface,
  surfaceHover: PALETTE.surfaceHover,
  ok: PALETTE.ok,
  err: PALETTE.err,
  warn: PALETTE.warn,
} as const;

/**
 * Backward-compatible names used by existing components.
 * Keep these aliases; update their values through PALETTE above.
 */
export const colors = {
  terminalBg: PALETTE.terminalBg,
  surface: PALETTE.surface,
  surfaceHover: PALETTE.surfaceHover,
  lavender: PALETTE.japanese,
  cyan: PALETTE.translation,
  gold: PALETTE.warn,
  foreground: PALETTE.foreground,
  secondary: PALETTE.secondary,
  muted: PALETTE.muted,
} as const;

/** Chalk instances are generated from the same palette source. */
export const chalkColors = {
  accent: chalk.hex(PALETTE.accent),
  ok: chalk.hex(PALETTE.ok),
  err: chalk.hex(PALETTE.err),
  warn: chalk.hex(PALETTE.warn),
  muted: chalk.hex(PALETTE.muted),
  foreground: chalk.hex(PALETTE.foreground),
  secondary: chalk.hex(PALETTE.secondary),
  japanese: chalk.hex(PALETTE.japanese),
  translation: chalk.hex(PALETTE.translation),
  terminalBg: chalk.hex(PALETTE.terminalBg),
  surface: chalk.hex(PALETTE.surface),
  surfaceHover: chalk.hex(PALETTE.surfaceHover),
  bar: chalk.hex(PALETTE.bar),
  menu: chalk.hex(PALETTE.menu),
  menuSelected: chalk.hex(PALETTE.menuSelected),
  menuText: chalk.hex(PALETTE.menuText),
  menuSelectedText: chalk.hex(PALETTE.menuSelectedText),
} as const;

export type ChalkColorRole = keyof typeof chalkColors;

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

/** ANSI 256-color equivalents, derived from PALETTE. */
export const ansi256Colors = {
  accent: hexToAnsi256(PALETTE.accent),
  ok: hexToAnsi256(PALETTE.ok),
  err: hexToAnsi256(PALETTE.err),
  warn: hexToAnsi256(PALETTE.warn),
  muted: hexToAnsi256(PALETTE.muted),
  foreground: hexToAnsi256(PALETTE.foreground),
  secondary: hexToAnsi256(PALETTE.secondary),
  japanese: hexToAnsi256(PALETTE.japanese),
  translation: hexToAnsi256(PALETTE.translation),
  terminalBg: hexToAnsi256(PALETTE.terminalBg),
  surface: hexToAnsi256(PALETTE.surface),
  surfaceHover: hexToAnsi256(PALETTE.surfaceHover),
  bar: hexToAnsi256(PALETTE.bar),
  menu: hexToAnsi256(PALETTE.menu),
  menuSelected: hexToAnsi256(PALETTE.menuSelected),
  menuText: hexToAnsi256(PALETTE.menuText),
  menuSelectedText: hexToAnsi256(PALETTE.menuSelectedText),
} as const;

export type AnsiColorRole = keyof typeof ansi256Colors;

/** ANSI foreground escape sequence for a palette role. */
export function getAnsiColor(role: AnsiColorRole): string {
  return `\x1b[38;5;${ansi256Colors[role]}m`;
}

/** ANSI background escape sequence for a palette role. */
export function getAnsiBackgroundColor(role: AnsiColorRole): string {
  return `\x1b[48;5;${ansi256Colors[role]}m`;
}

/** Style a string with a palette color. Useful for Ink text children. */
export function colorize(role: ChalkColorRole, text: string, bold = false): string {
  const color = chalkColors[role];
  return bold ? color.bold(text) : color(text);
}

/** Prompt-toolkit-compatible style strings, retained for reference/migration. */
export const PT_STYLE = {
  prompt: `bold ${PALETTE.accent}`,
  'prompt.label': PALETTE.muted,
  placeholder: `${PALETTE.muted} italic`,
  'bottom-toolbar': `bg:${PALETTE.bar} ${PALETTE.muted} noreverse`,
  'bottom-toolbar.text': `bg:${PALETTE.bar} ${PALETTE.muted} noreverse`,
  'completion-menu.completion': `bg:${PALETTE.menu} ${PALETTE.menuText}`,
  'completion-menu.completion.current': `bg:${PALETTE.menuSelected} ${PALETTE.menuSelectedText}`,
  'completion-menu.meta.completion': `bg:${PALETTE.menu} ${PALETTE.accent}`,
  'completion-menu.meta.completion.current': `bg:${PALETTE.menuSelected} ${PALETTE.menuSelectedText}`,
  'auto-suggestion': PALETTE.muted,
} as const;

/** Semantic style strings for consumers that use the legacy THEME API. */
export const THEME = {
  accent: `bold ${PALETTE.accent}`,
  ok: `bold ${PALETTE.ok}`,
  err: `bold ${PALETTE.err}`,
  warn: PALETTE.warn,
  muted: PALETTE.muted,
  ja: `bold ${PALETTE.japanese}`,
  idn: `bold ${PALETTE.translation}`,
  key: `bold ${PALETTE.warn}`,
  title: `bold ${PALETTE.accent}`,
} as const;

export type ThemeRole = keyof typeof THEME;

/** Border styles are structural tokens, not colors. */
export const borderStyle = {
  single: 'single',
  double: 'double',
  round: 'round',
  bold: 'bold',
} as const;

/** Typography hierarchy; all colors come from the centralized palette. */
export const typography = {
  appTitle: { bold: true, color: PALETTE.translation },
  sectionHeading: { bold: true, color: PALETTE.translation },
  japanese: { bold: false, color: PALETTE.japanese },
  translation: { bold: false, color: PALETTE.translation },
  command: { bold: true, color: PALETTE.gold },
  description: { bold: false, color: PALETTE.foreground },
  metadata: { bold: false, color: PALETTE.secondary },
  hint: { bold: false, color: PALETTE.muted },
  ok: { bold: true, color: PALETTE.ok },
  err: { bold: true, color: PALETTE.err },
  warn: { bold: false, color: PALETTE.warn },
} as const;

/** Get the HEX value for a semantic role. */
export function getSemanticColor(role: keyof typeof semantic): string {
  return semantic[role];
}

export function getThemeStyle(role: ThemeRole): string {
  return THEME[role];
}

export function getPaletteColor(role: PaletteRole): string {
  return PALETTE[role];
}
