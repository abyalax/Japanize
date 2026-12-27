import { ThemeToggle } from '@/components/ThemeToggle';

/** Placeholder sampai slicing P7; ThemeToggle pindah ke Settings dan sidebar (P5, P14). */
export function Dashboard() {
  return (
    <main className="mx-auto max-w-md space-y-4 px-4 py-5">
      <h1 className="text-lg font-bold text-primary">Japanize</h1>
      <section className="surface-card space-y-4 rounded-2xl p-5">
        <p className="font-jp text-4xl font-semibold" lang="ja">
          日本語
        </p>
        <p className="text-sm text-muted-foreground">The web version is being built. Choose a theme to try it.</p>
        <ThemeToggle />
      </section>
    </main>
  );
}
