export const ROUTE_IDS = [
  'dashboard',
  'words',
  'sentences',
  'kana',
  'kanaquiz',
  'kanji',
  'grammar',
  'review',
  'stats',
  'settings',
  'help',
  'quiz',
  'weak',
  'history',
  'patterns',
  'build',
  'translate',
  'gstats',
  'pola',
  'learn',
  'search',
  'listening',
] as const;

export type RouteId = (typeof ROUTE_IDS)[number];

export const PATHS = Object.fromEntries(ROUTE_IDS.map((id) => [id, id === 'dashboard' ? '/' : `/${id}`])) as Record<
  RouteId,
  string
>;

/** Practice sessions: once left, they are never reopened through history. */
export const SESSION_ROUTES: ReadonlySet<RouteId> = new Set<RouteId>(['quiz', 'build', 'translate', 'pola']);

export function routeFromPath(pathname: string): RouteId {
  return ROUTE_IDS.find((id) => PATHS[id] === pathname) ?? 'dashboard';
}
