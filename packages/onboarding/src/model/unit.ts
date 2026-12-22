import { UnknownUnitError } from '../errors';
import type { JlptLevel } from './levels';

/** Open union: new tracks can be added without touching the engine. */
export type TrackId = 'lesson' | 'grammar' | 'sentences' | (string & {});

export interface UnitRef {
  track: TrackId;
  /** 1-based, as shown to the user ("Lesson 1"). */
  number: number;
}

export interface UnitInfo {
  ref: UnitRef;
  title: string;
  itemCount: number;
  /** false => shown as "coming soon", skipped by recommend(). */
  ready: boolean;
  /** From manifest or GrammarPattern.level; adapters default to 'N5'. */
  level: JlptLevel;
  estMinutes?: number;
  /** Optional prerequisites beyond the default journey ordering. */
  requires?: UnitRef[];
}

/** Stable string key, also the static-mode notation: "lesson:1". */
export function refKey(ref: UnitRef): string {
  return `${ref.track}:${ref.number}`;
}

export function sameRef(a: UnitRef, b: UnitRef): boolean {
  return a.track === b.track && a.number === b.number;
}

/** Parses "lesson:1" (or "grammar 3") back into a UnitRef. */
export function parseRef(text: string): UnitRef {
  // Separator kelas gabungan `[:\s]+` (bukan `\s*[: ]\s*`) supaya tidak ada dua grup quantified
  // yang sama-sama bisa menelan spasi — ambiguitas itu yang bikin regex super-linear di input panjang.
  const match = /^\s*([a-z][a-z0-9_-]*)[:\s]+(\d+)\s*$/i.exec(text);
  const number = match ? Number(match[2]) : 0;
  if (!match || number < 1) throw new UnknownUnitError(`Invalid unit reference: "${text}" (expected e.g. "lesson:1")`);
  return { track: (match[1] as string).toLowerCase(), number };
}
