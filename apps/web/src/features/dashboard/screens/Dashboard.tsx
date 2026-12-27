import { ROUTE_IDS, type RouteId, SESSION_ROUTES } from '@japanize/router';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useNavigator } from '@/lib/navigation';
import { ROUTE_TITLES } from '@/lib/routeTitles';

/** Placeholder sampai slicing P7; menu pindah ke shell (P4) dan ThemeToggle ke Settings (P14). */
export function Dashboard() {
  const navigator = useNavigator();
  const open = (id: RouteId) => {
    // route sesi butuh id sesi agar parameternya dianggap sah
    if (SESSION_ROUTES.has(id)) navigator.go(id as 'quiz', { session: Date.now() });
    else navigator.go(id);
  };
  return (
    <main className="mx-auto max-w-md space-y-4 px-4 py-5">
      <h1 className="text-lg font-bold text-primary">Japanize</h1>
      <Card>
        <p className="font-jp text-4xl font-semibold" lang="ja">
          日本語
        </p>
        <p className="text-sm text-muted-foreground">The web version is being built. Choose a theme to try it.</p>
        <ThemeToggle />
      </Card>
      <nav aria-label="Pages" className="grid grid-cols-2 gap-2">
        {ROUTE_IDS.filter((id) => id !== 'dashboard').map((id) => (
          <Button key={id} variant="secondary" onClick={() => open(id)}>
            {ROUTE_TITLES[id]}
          </Button>
        ))}
      </nav>
    </main>
  );
}
