import { buildRoutes, createNavigator, type LearnPort, learnGuard, type Navigator, PATHS, routeFromPath } from '@japanize/router';
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { RootLayout } from '@/layouts/RootLayout';
import { RouteErrorView } from './RouteErrorView';
import { views } from './views';

/** Onboarding web belum ada (P13): tidak pernah tertaut maupun berjalan. */
const NO_LEARN: LearnPort = { isLinked: () => false, isRunning: () => false, settle: () => {} };

export interface AppRouterOptions {
  learn?: LearnPort;
  /** test memakai createMemoryRouter */
  create?: (routes: RouteObject[]) => ReturnType<typeof createBrowserRouter>;
}

export interface AppRouterHandle {
  router: ReturnType<typeof createBrowserRouter>;
  navigator: Navigator;
}

function appRoutes(): RouteObject[] {
  const [root, ...rest] = buildRoutes({ views, Layout: RootLayout, ErrorView: RouteErrorView });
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

export function createAppRouter({ learn = NO_LEARN, create = createBrowserRouter }: AppRouterOptions = {}): AppRouterHandle {
  const router = create(appRoutes());
  const navigator = createNavigator(router);

  let previous = router.state.location;
  router.subscribe(({ location }) => {
    if (location.key === previous.key) return;
    const redirect = learnGuard(routeFromPath(previous.pathname), routeFromPath(location.pathname), learn);
    previous = location;
    if (redirect) queueMicrotask(() => void router.navigate(PATHS[redirect], { replace: true }));
  });

  return { router, navigator };
}
