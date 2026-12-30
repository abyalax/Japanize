import type { RouteId } from '@japanize/router';
import { useEffect } from 'react';
import { useServices } from './services.js';

export interface TranscriptEntry {
  id: number;
  time: string;
  command: string;
  lines: string[];
}

export const TRANSCRIPT_LIMIT = 50;

const COMMAND_NAMES: Partial<Record<RouteId, string>> = { pola: 'kalimat' };
const ARGUMENT_KEYS = ['patternId', 'lesson', 'limit'];

/** The command that would open this history entry again, for its title line. */
export function commandFor(route: RouteId, search: string): string {
  const query = new URLSearchParams(search);
  const args = ARGUMENT_KEYS.map((key) => query.get(key)).filter(Boolean);
  return [`/${COMMAND_NAMES[route] ?? route}`, ...args].join(' ');
}

/** Plain-text record of screens that were left. Screens are never kept mounted. */
export function createTranscript() {
  let pending: string[] | null = null;
  let counter = 0;
  let entries: TranscriptEntry[] = [];
  return {
    /** what the active screen wants kept if it is left now */
    declare(lines: string[]): void {
      pending = lines;
    },
    commit(command: string, now = new Date(), renderedLines?: string[]): void {
      if (!pending) return;
      counter += 1;
      const lines = renderedLines?.some((line) => line.trim()) ? renderedLines : pending;
      const entry = { id: counter, time: now.toTimeString().slice(0, 5), command, lines };
      entries = [...entries, entry].slice(-TRANSCRIPT_LIMIT);
      pending = null;
    },
    entries: (): readonly TranscriptEntry[] => entries,
  };
}

export type Transcript = ReturnType<typeof createTranscript>;

/** A screen declares what to keep; the shell commits it on leave. */
export function useScreenSummary(lines: string[]): void {
  const { transcript } = useServices();
  // Every render: navigating to the same screen commits and clears, then the screen declares again.
  useEffect(() => transcript.declare(lines));
}
