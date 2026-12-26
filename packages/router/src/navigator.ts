import type { createMemoryRouter } from 'react-router';
import { createClosedSessions } from './guards';
import { encodeParams, type ParamsOf } from './params';
import { PATHS, type RouteId, routeFromPath, SESSION_ROUTES } from './routes';

/** The data router returned by createMemoryRouter / createBrowserRouter. */
export type AppRouter = ReturnType<typeof createMemoryRouter>;

export interface Navigator {
  current(): RouteId;
  go<K extends RouteId>(id: K, params?: ParamsOf<K>): void;
  back(): void;
  forward(): void;
}

export function createNavigator(router: AppRouter): Navigator {
  const closed = createClosedSessions();
  let previous = router.state.location;

  router.subscribe(({ location }) => {
    if (location.key === previous.key) return;
    closed.leave(routeFromPath(previous.pathname), previous.key);
    previous = location;
    if (!closed.isClosed(location.key)) return;
    queueMicrotask(() => {
      if (router.state.location.key === location.key) void router.navigate(PATHS.dashboard, { replace: true });
    });
  });

  const current = (): RouteId => routeFromPath(router.state.location.pathname);

  return {
    current,
    go(id, params) {
      const replace = SESSION_ROUTES.has(current()) || router.state.location.pathname === PATHS[id];
      void router.navigate({ pathname: PATHS[id], search: encodeParams(params as object | undefined) }, { replace });
    },
    back: () => void router.navigate(-1),
    forward: () => void router.navigate(1),
  };
}
