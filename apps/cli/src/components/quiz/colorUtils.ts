import type { Question } from '@japanize/core';
import { shownAnswer } from '../../lib/format.js';

// Design system color mapping
export const promptColor = (q: Question): string => (q.direction === 'id-ja' ? 'cyan' : 'magenta');
export const answerColor = (q: Question): string => (q.direction === 'id-ja' ? 'magenta' : 'cyan');
export { shownAnswer };
