import { type RouteId, SESSION_ROUTES, useRouteParams } from '@japanize/router';
import { useShellText } from '@/lib/i18n';
import { isFocusRoute, useNavigator } from '@/lib/navigation';
import { SectionHeading } from './Card';
import { SessionGuard } from './SessionGuard';
import { EmptyState } from './States';

/** Halaman sementara untuk route yang belum di-slicing (P7–P14). */
export function PlaceholderScreen({ id }: { id: RouteId }) {
  const t = useShellText();
  const navigator = useNavigator();
  const params = useRouteParams(id);
  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-5">
      {/* di luar layar fokus, judul sudah ada di header */}
      {isFocusRoute(id) && <SectionHeading title={t.title(id)} />}
      {params && (
        <dl className="surface-soft grid grid-cols-2 gap-1 rounded-xl p-4 text-xs">
          {Object.entries(params).map(([key, value]) => (
            <div key={key} className="contents">
              <dt className="text-muted-foreground">{key}</dt>
              <dd className="break-words">{String(value)}</dd>
            </div>
          ))}
        </dl>
      )}
      <EmptyState message="This page is not built yet." actionLabel="Back to home" onAction={() => navigator.go('dashboard')} />
      {SESSION_ROUTES.has(id) && <SessionGuard active />}
    </div>
  );
}
