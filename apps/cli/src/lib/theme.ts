/**
 * Design tokens for CLI UI based on docs/ui/cli-ui-design-systems.md
 * 
 * Color palette:
 * - terminal-bg: #131313 - Main terminal background
 * - surface: #24283B - Popup, autocomplete and highlighted rows
 * - surface-hover: #25293C - Secondary surface or selected row
 * - primary: #7AA2F7 - Main accent, prompt, border and active state
 * - lavender: #BB9AF7 - Japanese vocabulary and language-specific content
 * - cyan: #7DCFFF - Indonesian translations and data emphasis
 * - gold: #E0AF68 - Commands, shortcuts and actionable hints
 * - foreground: #C0CAF5 - Main readable text
 * - secondary: #9AA5CE - Labels, metadata and supporting text
 * - muted: #565F89 - De-emphasized text and inactive details
 */

/**
 * Color tokens matching the design system
 */
export const colors = {
  terminalBg: '#131313',
  surface: '#24283B',
  surfaceHover: '#25293C',
  primary: '#7AA2F7',
  lavender: '#BB9AF7',
  cyan: '#7DCFFF',
  gold: '#E0AF68',
  foreground: '#C0CAF5',
  secondary: '#9AA5CE',
  muted: '#565F89',
} as const;

/**
 * Semantic color aliases for consistent usage
 */
export const semantic = {
  border: colors.primary,
  command: colors.gold,
  japanese: colors.lavender,
  translation: colors.cyan,
  metadata: colors.secondary,
  inactive: colors.muted,
} as const;

/**
 * Ink color names that map to our design tokens
 * Ink supports: black, red, green, yellow, blue, magenta, cyan, white, gray
 * We'll use approximate mappings for colors not directly available
 */
export const inkColors = {
  terminalBg: 'black',
  surface: 'blue',
  primary: 'blue',
  lavender: 'magenta',
  cyan: 'cyan',
  gold: 'yellow',
  foreground: 'white',
  secondary: 'gray',
  muted: 'gray',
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
  /** Application title - Bold, primary or accent color */
  appTitle: { bold: true, color: inkColors.primary },
  /** Section heading - Bold, primary color */
  sectionHeading: { bold: true, color: inkColors.primary },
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
    [colors.primary]: 'blue',
    [colors.lavender]: 'magenta',
    [colors.cyan]: 'cyan',
    [colors.gold]: 'yellow',
    [colors.foreground]: 'white',
    [colors.secondary]: 'gray',
    [colors.muted]: 'gray',
  };
  return colorMap[hex] || 'white';
}
