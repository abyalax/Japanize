import { buildRoutes, createNavigator, type LearnPort, learnGuard, type Navigator, PATHS, routeFromPath } from '@japanize/router';
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { loadRepositories } from '@/app/data';
import { AppShell } from '@/app/shell/AppShell';
import { LearnHost } from '@/data/learn';
import type { LoadRepositories } from '@/data/repositories';
import { RouteErrorView } from './RouteErrorView';
import { views } from './views';

export interface AppRouterOptions {
  /** pengganti aturan onboarding, untuk test */
  learn?: LearnPort;
  data?: LoadRepositories;
  /** test memakai createMemoryRouter */
  create?: (routes: RouteObject[]) => ReturnType<typeof createBrowserRouter>;
}

export interface AppRouterHandle {
  router: ReturnType<typeof createBrowserRouter>;
  navigator: Navigator;
  learn: LearnHost;
}

function appRoutes(): RouteObject[] {
  const [root, ...rest] = buildRoutes({ views, Layout: AppShell, ErrorView: RouteErrorView });
  if (!root) throw new Error('buildRoutes tidak menghasilkan route');
  const dev: RouteObject[] = import.meta.env.DEV
    ? [
        {
          path: 'dev/components',
          HydrateFallback: () => null,
          lazy: async () => ({ Component: (await import('@/app/dev/ComponentsPage')).ComponentsPage }),
        },
      ]
    : [];
  const fallback: RouteObject = { path: '*', Component: RedirectHome };
  return [{ ...root, children: [...(root.children ?? []), ...dev, fallback] } as RouteObject, ...rest];
}

function RedirectHome() {
  return <Navigate to={PATHS.dashboard} replace />;
}

export function createAppRouter({
  learn,
  data = loadRepositories,
  create = createBrowserRouter,
}: AppRouterOptions = {}): AppRouterHandle {
  const host = new LearnHost(data);
  const router = create(appRoutes());
  const navigator = createNavigator(router);

  let previous = router.state.location;
  router.subscribe(({ location }) => {
    if (location.key === previous.key) return;
    const redirect = learnGuard(routeFromPath(previous.pathname), routeFromPath(location.pathname), learn ?? host);
    previous = location;
    if (redirect) queueMicrotask(() => void router.navigate(PATHS[redirect], { replace: true }));
  });

  return { router, navigator, learn: host };
}
