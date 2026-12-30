import type { RouteId } from '@japanize/router';
import type { ReactNode } from 'react';
import { IconButton } from '@/components/Button';
import { useBack } from '@/lib/navigation';
import { ROUTE_TITLES } from '@/lib/routeTitles';

export interface SessionFrameProps {
  route: RouteId;
  /** tujuan tombol keluar bila tidak ada halaman sebelumnya */
  fallback: RouteId;
  children: ReactNode;
}

/** Layar latihan tidak punya header aplikasi, jadi judul dan tombol keluar ada di sini. */
export function SessionFrame({ route, fallback, children }: SessionFrameProps) {
  const back = useBack(fallback);
  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-5">
      <div className="flex items-center gap-3">
        <IconButton icon="back" label="Exit" onClick={back} />
        <h1 className="text-base font-semibold text-primary">{ROUTE_TITLES[route]}</h1>
      </div>
      {children}
    </div>
  );
}
