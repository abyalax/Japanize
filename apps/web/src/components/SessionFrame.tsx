import type { RouteId } from '@japanize/router';
import type { ReactNode } from 'react';
import { IconButton } from '@/components/Button';
import { useShellText, useWebUi } from '@/lib/i18n';
import { useBack } from '@/lib/navigation';

export interface SessionFrameProps {
  route: RouteId;
  /** tujuan tombol keluar bila tidak ada halaman sebelumnya */
  fallback: RouteId;
  children: ReactNode;
}

/** Layar latihan tidak punya header aplikasi, jadi judul dan tombol keluar ada di sini. */
export function SessionFrame({ route, fallback, children }: SessionFrameProps) {
  const ui = useWebUi();
  const t = useShellText();
  const back = useBack(fallback);
  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-5">
      <div className="flex items-center gap-3">
        <IconButton icon="back" label={ui.exit} onClick={back} />
        <h1 className="text-base font-semibold text-primary">{t.title(route)}</h1>
      </div>
      {children}
    </div>
  );
}
