import { RouterProvider } from 'react-router/dom';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import type { AppRouterHandle } from '@/app/router/createAppRouter';
import { NavigatorContext } from '@/lib/navigation';

export function App({ app }: { app: AppRouterHandle }) {
  return (
    <ThemeProvider>
      <NavigatorContext.Provider value={app.navigator}>
        <RouterProvider router={app.router} />
      </NavigatorContext.Provider>
    </ThemeProvider>
  );
}
