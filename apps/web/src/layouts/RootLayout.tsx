import { Outlet } from 'react-router';

/** Kerangka sementara; header dan bottom nav dibuat di P4. */
export function RootLayout() {
  return (
    <div className="min-h-dvh">
      <Outlet />
    </div>
  );
}
