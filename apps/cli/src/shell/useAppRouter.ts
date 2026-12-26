import { buildRoutes, createNavigator, ROUTE_IDS, type RouteId, type RouteViews, routeFromPath } from '@japanize/router';
import { useState, useSyncExternalStore } from 'react';
import { createMemoryRouter } from 'react-router';
import { CLI_ROUTES } from '../router/registry.js';
import type { CliRoute } from '../router/types.js';
import { RenderAppLayout } from '../screens/RenderAppLayout.js';
import { RouteError } from './RouteError.js';

export type RouteOverrides = Partial<Record<RouteId, CliRoute>>;

export function useAppRouter(initialEntry: string, overrides?: RouteOverrides) {
  const [{ router, navigator, table }] = useState(() => {
    const table = { ...CLI_ROUTES, ...overrides };
    const views = Object.fromEntries(ROUTE_IDS.map((id) => [id, table[id].Component])) as unknown as RouteViews;
    const router = createMemoryRouter(buildRoutes({ views, Layout: RenderAppLayout, ErrorView: RouteError }), {
      initialEntries: [initialEntry],
    });
    return { router, navigator: createNavigator(router), table };
  });
  const location = useSyncExternalStore(router.subscribe, () => router.state.location);
  const screen = routeFromPath(location.pathname);
  return { router, navigator, location, screen, meta: table[screen].meta };
}
