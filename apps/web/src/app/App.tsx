import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { Dashboard } from '@/features/dashboard/screens/Dashboard';

export function App() {
  return (
    <ThemeProvider>
      <Dashboard />
    </ThemeProvider>
  );
}
