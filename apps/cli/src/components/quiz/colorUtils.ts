import type { Question } from '@japanize/core';
import { shownAnswer } from '../../lib/format.js';
import { PALETTE } from '../../lib/theme.js';

/**
 * Design system color mapping using the modular PALETTE.
 * Maps question direction to appropriate language-specific colors
 */
export const promptColor = (q: Question): string => (q.direction === 'id-ja' ? PALETTE.indonesian : PALETTE.japanese);
export const answerColor = (q: Question): string => (q.direction === 'id-ja' ? PALETTE.indonesian : PALETTE.japanese);

/**
 * Get the hex color for a question direction
 */
export const promptColorHex = (q: Question): string => (q.direction === 'id-ja' ? PALETTE.indonesian : PALETTE.japanese);
export const answerColorHex = (q: Question): string => (q.direction === 'id-ja' ? PALETTE.japanese : PALETTE.indonesian);

export { shownAnswer };
