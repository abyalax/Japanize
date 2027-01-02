import { useMemo } from 'react';
import { useLocation } from 'react-router';
import type { RouteId } from './routes';

export interface GrammarRoute {
  patternId?: string;
  count?: number;
  lesson?: number;
  direction?: 'id-ja' | 'ja-id';
  session: number;
}

/** Kumpulan kata khusus untuk quiz; tanpa ini quiz memakai pelajaran pilihan. */
export const QUIZ_SOURCES = ['due', 'weak', 'missed'] as const;
export type QuizSource = (typeof QUIZ_SOURCES)[number];

export interface RouteParamsMap {
  words: { lesson?: number };
  listening: { lesson?: number };
  stats: { report?: string; period?: string };
  weak: { limit?: number };
  history: { limit?: number };
  quiz: { session: number; lesson?: number; count?: number; source?: QuizSource };
  patterns: GrammarRoute;
  build: GrammarRoute;
  translate: GrammarRoute;
  pola: GrammarRoute;
  gstats: GrammarRoute;
}

export type ParamsOf<K extends RouteId> = K extends keyof RouteParamsMap ? RouteParamsMap[K] : undefined;

const GRAMMAR_KEYS = ['patternId', 'count', 'lesson', 'direction', 'session'] as const;
const KEYS: { [K in keyof RouteParamsMap]: readonly (keyof RouteParamsMap[K] & string)[] } = {
  words: ['lesson'],
  listening: ['lesson'],
  stats: ['report', 'period'],
  weak: ['limit'],
  history: ['limit'],
  quiz: ['session', 'lesson', 'count', 'source'],
  patterns: GRAMMAR_KEYS,
  build: GRAMMAR_KEYS,
  translate: GRAMMAR_KEYS,
  pola: GRAMMAR_KEYS,
  gstats: GRAMMAR_KEYS,
};
const NUMERIC: ReadonlySet<string> = new Set(['lesson', 'limit', 'session', 'count']);

export function encodeParams(params: object | undefined): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined && value !== null) search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

function parseValue(key: string, raw: string): string | number | undefined {
  if (NUMERIC.has(key)) return /^-?\d+$/.test(raw) ? Number(raw) : undefined;
  if (key === 'direction') return raw === 'id-ja' || raw === 'ja-id' ? raw : undefined;
  if (key === 'source') return QUIZ_SOURCES.find((source) => source === raw);
  return raw;
}

/** Returns undefined when there is nothing usable, including a session route without its session id. */
export function decodeParams<K extends RouteId>(id: K, search: string): ParamsOf<K> | undefined {
  const keys: readonly string[] = (KEYS as Partial<Record<RouteId, readonly string[]>>)[id] ?? [];
  const query = new URLSearchParams(search);
  const result: Record<string, string | number> = {};
  for (const key of keys) {
    const raw = query.get(key);
    const value = raw === null ? undefined : parseValue(key, raw);
    if (value !== undefined) result[key] = value;
  }
  if (Object.keys(result).length === 0 || (keys.includes('session') && result.session === undefined)) return undefined;
  return result as ParamsOf<K>;
}

export function useRouteParams<K extends RouteId>(id: K): ParamsOf<K> | undefined {
  const { search } = useLocation();
  return useMemo(() => decodeParams(id, search), [id, search]);
}
