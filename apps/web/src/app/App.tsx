import { RouterProvider } from 'react-router/dom';
import { loadRepositories } from '@/app/data';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import type { AppRouterHandle } from '@/app/router/createAppRouter';
import { DataContext } from '@/data/context';
import { LearnContext } from '@/data/learnContext';
import type { LoadRepositories } from '@/data/repositories';
import { NavigatorContext } from '@/lib/navigation';

export function App({ app, data = loadRepositories }: { app: AppRouterHandle; data?: LoadRepositories }) {
  return (
    <ThemeProvider>
      <DataContext.Provider value={data}>
        <LearnContext.Provider value={app.learn}>
          <NavigatorContext.Provider value={app.navigator}>
            <RouterProvider router={app.router} />
          </NavigatorContext.Provider>
        </LearnContext.Provider>
      </DataContext.Provider>
    </ThemeProvider>
  );
}
