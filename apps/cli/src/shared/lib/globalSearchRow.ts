import type { CardRecord } from '@japanize/database';
import { padTerminal, truncateTerminal } from './terminalText.js';

/** Share of the row given to the Japanese column; the rest goes to the meaning column (locale aktif). */
const JA_SHARE = 0.4;

/**
 * One result line: Japanese and Indonesian side by side in fixed columns, truncated so it never wraps.
 * Widths are measured in terminal cells, so wide Japanese characters line up.
 */
export function formatResultRow(record: CardRecord, width: number, meaning: string): string {
  const jaWidth = Math.max(4, Math.floor(width * JA_SHARE));
  const idWidth = Math.max(0, width - jaWidth - 2);
  const ja = padTerminal(truncateTerminal(record.card.ja, jaWidth), jaWidth);
  const id = truncateTerminal(meaning, idWidth);
  return `${ja}  ${id}`;
}
