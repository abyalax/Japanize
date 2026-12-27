import { type AppRouter, learnGuard, PATHS, type RouteId, routeFromPath } from '@japanize/router';
import { useLayoutEffect, useRef } from 'react';
import type { LearnHost } from '../features/onboarding/host.js';

/** One subscription for go, back and forward: apply the onboarding rule and reset shell key state. */
export function useRouteEffects(
  router: AppRouter,
  learnHost: LearnHost,
  reset: (to: RouteId, left: AppRouter['state']['location']) => void,
): void {
  const resetRef = useRef(reset);
  resetRef.current = reset;
  useLayoutEffect(() => {
    let previous = router.state.location;
    return router.subscribe(({ location }) => {
      if (location.key === previous.key) return;
      const left = previous;
      const from = routeFromPath(left.pathname);
      previous = location;
      const to = routeFromPath(location.pathname);
      resetRef.current(to, left);
      const redirect = learnGuard(from, to, {
        isLinked: () => learnHost.link !== null,
        isRunning: () => learnHost.engine.state().name === 'running',
        settle: () => learnHost.settle(),
      });
      if (redirect) queueMicrotask(() => void router.navigate(PATHS[redirect], { replace: true }));
    });
  }, [router, learnHost]);
}
