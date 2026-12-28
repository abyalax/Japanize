import type { ReactNode } from 'react';

/** Untuk sesi latihan: seluruh layar milik konten. */
export function FocusLayout({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-0 flex-1 overflow-y-auto pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]">
      {children}
    </main>
  );
}
