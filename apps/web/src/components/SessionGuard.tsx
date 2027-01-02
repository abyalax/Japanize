import { useCallback } from 'react';
import { useBeforeUnload, useBlocker, useLocation } from 'react-router';
import { useT, useWebUi } from '@/lib/i18n';
import { ConfirmDialog } from './ConfirmDialog';

/**
 * Minta konfirmasi sebelum meninggalkan sesi yang belum selesai (navigasi, back browser,
 * reload, atau tutup tab). Hanya satu instance boleh aktif dalam satu waktu.
 */
export function SessionGuard({ active }: { active: boolean }) {
  const t = useT();
  const ui = useWebUi();
  const session = useLocation();
  // Hanya navigasi yang berangkat dari halaman sesi ini. Tanpa syarat ini, redirect yang jalan
  // sebelum komponen ter-unmount (mis. learnGuard) ikut tertahan dan hilang.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      active &&
      currentLocation.key === session.key &&
      (currentLocation.pathname !== nextLocation.pathname || currentLocation.search !== nextLocation.search),
  );
  useBeforeUnload(
    useCallback(
      (event: BeforeUnloadEvent) => {
        if (active) event.preventDefault();
      },
      [active],
    ),
  );

  if (blocker.state !== 'blocked') return null;
  return (
    <ConfirmDialog
      title={ui.leaveSession}
      message={t('leaveMessage')}
      cancelLabel={t('keepPracticing')}
      confirmLabel={t('leave')}
      onCancel={() => blocker.reset()}
      onConfirm={() => blocker.proceed()}
    />
  );
}
