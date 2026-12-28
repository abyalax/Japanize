import { Card } from '@/components/Card';

/** Placeholder sampai slicing P7. */
export function Dashboard() {
  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-5">
      <Card>
        <p className="font-jp text-4xl font-semibold" lang="ja">
          日本語
        </p>
        <p className="text-sm text-muted-foreground">The web version is being built. Use the menu to look around.</p>
      </Card>
    </div>
  );
}
