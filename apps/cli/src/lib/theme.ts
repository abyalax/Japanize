/**
 * Modular color palette for CLI UI based on Tokyo Night theme
 * Design tokens for CLI UI based on docs/ui/cli-ui-design-systems.md
 */

import chalk from 'chalk';

/**
 * Base color palette with hex values
 */
export const PALETTE = {
  accent: '#7aa2f7',
  ok: '#9ece6a',
  err: '#f7768e',
  warn: '#e0af68',
  muted: '#7f86a8',
  ja: '#bb9af7',
  idn: '#7dcfff',
  bar: '#1f2335',
  menu: '#24283b',
  menuSel: '#3d59a1',
} as const;

/**
 * Chalk color instances for hex color support
 * Use these with chalkInstance('text') to get styled strings
 */
export const chalkColors = {
  accent: chalk.hex(PALETTE.accent),
  ok: chalk.hex(PALETTE.ok),
  err: chalk.hex(PALETTE.err),
  warn: chalk.hex(PALETTE.warn),
  muted: chalk.hex(PALETTE.muted),
  ja: chalk.hex(PALETTE.ja),
  idn: chalk.hex(PALETTE.idn),
  bar: chalk.hex(PALETTE.bar),
  menu: chalk.hex(PALETTE.menu),
  menuSel: chalk.hex(PALETTE.menuSel),
} as const;

/**
 * Convert hex color to ANSI 256-color code
 * Used for Ink components that support ANSI codes
 */
function hexToAnsi256(hex: string): number {
  const r = Number.parseInt(hex.slice(1, 3), 16);
  const g = Number.parseInt(hex.slice(3, 5), 16);
  const b = Number.parseInt(hex.slice(5, 7), 16);

  // Convert to 6x6x6 RGB cube (216 colors)
  const r6 = Math.floor(r / 255 * 5);
  const g6 = Math.floor(g / 255 * 5);
  const b6 = Math.floor(b / 255 * 5);

  return 16 + 36 * r6 + 6 * g6 + b6;
}

/**
 * ANSI 256-color codes for the palette
 * Can be used in Ink's color prop as "#hex" format is not supported directly
 * Instead, use the ansi() helper function to get the proper escape sequence
 */
export const ansi256Colors = {
  accent: hexToAnsi256(PALETTE.accent),
  ok: hexToAnsi256(PALETTE.ok),
  err: hexToAnsi256(PALETTE.err),
  warn: hexToAnsi256(PALETTE.warn),
  muted: hexToAnsi256(PALETTE.muted),
  ja: hexToAnsi256(PALETTE.ja),
  idn: hexToAnsi256(PALETTE.idn),
  bar: hexToAnsi256(PALETTE.bar),
  menu: hexToAnsi256(PALETTE.menu),
  menuSel: hexToAnsi256(PALETTE.menuSel),
} as const;

/**
 * Get ANSI escape sequence for a palette color
 * Returns the full escape sequence that can be used with Ink's Text component
 * Note: Ink doesn't natively support arbitrary ANSI codes in color prop,
 * but this can be used for custom rendering or chalk integration
 */
export function getAnsiColor(role: keyof typeof PALETTE): string {
  const code = ansi256Colors[role];
  return `\x1b[38;5;${code}m`;
}

/**
 * Get styled text using chalk with palette color
 * Returns a string with ANSI escape codes that Ink can render
 */
export function colorize(role: keyof typeof PALETTE, text: string, bold = false): string {
  const chalkColor = chalkColors[role];
  return bold ? chalkColor.bold(text) : chalkColor(text);
}

/**
 * Theme style mapping for semantic names
 * Maps semantic roles to styled strings (bold + color combinations)
 */
export const THEME = {
  accent: `bold ${PALETTE.accent}`,
  ok: `bold ${PALETTE.ok}`,
  err: `bold ${PALETTE.err}`,
  warn: PALETTE.warn,
  muted: PALETTE.muted,
  ja: `bold ${PALETTE.ja}`,
  idn: `bold ${PALETTE.idn}`,
  key: `bold ${PALETTE.warn}`,
  title: `bold ${PALETTE.accent}`,
} as const;

/**
 * Prompt toolkit style configuration
 * Note: This project uses Ink (React for CLI), not prompt_toolkit
 * This is kept for reference if migrating or for similar styling needs
 */
export const PT_STYLE = {
  prompt: `bold ${PALETTE.accent}`,
  'prompt.label': PALETTE.muted,
  placeholder: `${PALETTE.muted} italic`,
  'bottom-toolbar': `bg:${PALETTE.bar} ${PALETTE.muted} noreverse`,
  'bottom-toolbar.text': `bg:${PALETTE.bar} ${PALETTE.muted} noreverse`,
  'completion-menu.completion': `bg:${PALETTE.menu} #c0caf5`,
  'completion-menu.completion.current': `bg:${PALETTE.menuSel} #ffffff`,
  'completion-menu.meta.completion': `bg:${PALETTE.menu} ${PALETTE.accent}`,
  'completion-menu.meta.completion.current': `bg:${PALETTE.menuSel} #ffffff`,
  'auto-suggestion': PALETTE.muted,
} as const;

/**
 * Legacy color tokens matching the design system
 * Mapped to the new palette for backward compatibility
 */
export const colors = {
  terminalBg: '#131313',
  surface: PALETTE.menu,
  surfaceHover: '#25293C',
  lavender: PALETTE.ja,
  cyan: PALETTE.idn,
  gold: PALETTE.warn,
  foreground: '#C0CAF5',
  secondary: '#9AA5CE',
  muted: PALETTE.muted,
} as const;

/**
 * Semantic color aliases for consistent usage
 */
export const semantic = {
  border: PALETTE.accent,
  command: colors.gold,
  japanese: colors.lavender,
  translation: colors.cyan,
  metadata: colors.secondary,
  inactive: colors.muted,
  accent: PALETTE.accent,
  ok: PALETTE.ok,
  err: PALETTE.err,
  warn: PALETTE.warn,
} as const;

/**
 * Ink color names that map to our design tokens
 * Ink supports: black, red, green, yellow, blue, magenta, cyan, white, gray
 * We'll use approximate mappings for colors not directly available
 */
export const inkColors = {
  terminalBg: 'black',
  surface: 'blue',
  lavender: 'magenta',
  cyan: 'cyan',
  gold: 'yellow',
  foreground: 'white',
  secondary: 'gray',
  muted: 'gray',
  ok: 'green',
  err: 'red',
  warn: 'yellow',
} as const;

/**
 * Border styles
 */
export const borderStyle = {
  single: 'single',
  double: 'double',
  round: 'round',
  bold: 'bold',
} as const;

/**
 * Typography hierarchy
 */
export const typography = {
  /** Application title - Bold, accent color */
  appTitle: { bold: true, color: inkColors.cyan },
  /** Section heading - Bold, accent color */
  sectionHeading: { bold: true, color: inkColors.cyan },
  /** Japanese vocabulary - Lavender, medium or bold */
  japanese: { bold: false, color: inkColors.lavender },
  /** Translation - Cyan, medium or bold */
  translation: { bold: false, color: inkColors.cyan },
  /** Command - Gold, bold */
  command: { bold: true, color: inkColors.gold },
  /** Description - Foreground */
  description: { bold: false, color: inkColors.foreground },
  /** Metadata / labels - Secondary */
  metadata: { bold: false, color: inkColors.secondary },
  /** Hint / inactive text - Muted or secondary */
  hint: { bold: false, color: inkColors.muted },
  /** Success / OK state */
  ok: { bold: true, color: inkColors.ok },
  /** Error state */
  err: { bold: true, color: inkColors.err },
  /** Warning state */
  warn: { bold: false, color: inkColors.warn },
} as const;

/**
 * Helper to get color for semantic role
 */
export function getSemanticColor(role: keyof typeof semantic): string {
  return semantic[role];
}

/**
 * Helper to get ink color name from hex (approximate mapping)
 */
export function hexToInkColor(hex: string): string {
  const colorMap: Record<string, string> = {
    [PALETTE.accent]: 'cyan',
    [PALETTE.ok]: 'green',
    [PALETTE.err]: 'red',
    [PALETTE.warn]: 'yellow',
    [PALETTE.muted]: 'gray',
    [PALETTE.ja]: 'magenta',
    [PALETTE.idn]: 'cyan',
    [PALETTE.bar]: 'black',
    [PALETTE.menu]: 'blue',
    [PALETTE.menuSel]: 'blue',
    [colors.foreground]: 'white',
    [colors.secondary]: 'gray',
  };
  return colorMap[hex] || 'white';
}

/**
 * Get a styled string from the THEME object
 */
export function getThemeStyle(role: keyof typeof THEME): string {
  return THEME[role];
}

/**
 * Get a color from the PALETTE object
 */
export function getPaletteColor(role: keyof typeof PALETTE): string {
  return PALETTE[role];
}
