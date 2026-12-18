import type { Question } from '@japanize/core';
import { shownAnswer } from '../../lib/format.js';
import { inkColors, PALETTE } from '../../lib/theme.js';

/**
 * Design system color mapping using the modular palette
 * Maps question direction to appropriate language-specific colors
 */
export const promptColor = (q: Question): string => (q.direction === 'id-ja' ? inkColors.cyan : inkColors.lavender);
export const answerColor = (q: Question): string => (q.direction === 'id-ja' ? inkColors.lavender : inkColors.cyan);

/**
 * Get the hex color for a question direction
 */
export const promptColorHex = (q: Question): string => (q.direction === 'id-ja' ? PALETTE.idn : PALETTE.ja);
export const answerColorHex = (q: Question): string => (q.direction === 'id-ja' ? PALETTE.ja : PALETTE.idn);

export { shownAnswer };
