import type { RouteId } from '@japanize/router';
import type { ReactNode } from 'react';
import { IconButton } from '@/components/Button';
import { useNavigator } from '@/lib/navigation';
import { ROUTE_TITLES } from '@/lib/routeTitles';

/** Layar latihan tidak punya header aplikasi, jadi judul dan tombol keluar ada di sini. */
export function SessionFrame({ route, children }: { route: RouteId; children: ReactNode }) {
  const navigator = useNavigator();
  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-5">
      <div className="flex items-center gap-3">
        <IconButton icon="back" label="Exit" onClick={() => navigator.go('grammar')} />
        <h1 className="text-base font-semibold text-primary">{ROUTE_TITLES[route]}</h1>
      </div>
      {children}
    </div>
  );
}
