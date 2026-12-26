import { type AppRouter, learnGuard, PATHS, routeFromPath } from '@japanize/router';
import { useLayoutEffect, useRef } from 'react';
import type { LearnHost } from '../onboarding/host.js';

/** One subscription for go, back and forward: apply the onboarding rule and reset shell key state. */
export function useRouteEffects(router: AppRouter, learnHost: LearnHost, reset: () => void): void {
  const resetRef = useRef(reset);
  resetRef.current = reset;
  useLayoutEffect(() => {
    let previous = router.state.location;
    return router.subscribe(({ location }) => {
      if (location.key === previous.key) return;
      const from = routeFromPath(previous.pathname);
      previous = location;
      resetRef.current();
      const redirect = learnGuard(from, routeFromPath(location.pathname), {
        isLinked: () => learnHost.link !== null,
        isRunning: () => learnHost.engine.state().name === 'running',
        settle: () => learnHost.settle(),
      });
      if (redirect) queueMicrotask(() => void router.navigate(PATHS[redirect], { replace: true }));
    });
  }, [router, learnHost]);
}
