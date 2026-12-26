import { type RouteId, SESSION_ROUTES } from './routes';

/** What the onboarding rule needs from the host app. */
export interface LearnPort {
  isLinked(): boolean;
  isRunning(): boolean;
  settle(): void;
}

/** Returns the redirect target, if any. Settles the learning session as a side effect. */
export function learnGuard(from: RouteId, to: RouteId, learn: LearnPort): RouteId | null {
  if (learn.isLinked() && SESSION_ROUTES.has(from)) {
    learn.settle();
    return to === 'dashboard' ? 'learn' : null;
  }
  if (to === 'learn' && !learn.isLinked() && learn.isRunning()) learn.settle();
  return null;
}

/** Remembers the history entries of sessions that were left, so back/forward cannot restart them. */
export function createClosedSessions(): { leave(route: RouteId, key: string): void; isClosed(key: string): boolean } {
  const keys = new Set<string>();
  return {
    leave: (route, key) => {
      if (SESSION_ROUTES.has(route)) keys.add(key);
    },
    isClosed: (key) => keys.has(key),
  };
}
