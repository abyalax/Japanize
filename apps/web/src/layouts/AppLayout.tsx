import type { ReactNode } from 'react';

/** Header dan bottom nav diam, hanya `<main>` yang scroll. Tingginya diatur shell (100dvh). */
export function AppLayout({ header, bottomNav, scrollKey, children }: AppLayoutProps) {
  return (
    <>
      {header}
      {/* key: halaman baru mulai dari atas */}
      <main key={scrollKey} className="min-h-0 flex-1 overflow-y-auto">
        {children}
      </main>
      {bottomNav}
    </>
  );
}

export interface AppLayoutProps {
  header: ReactNode;
  bottomNav: ReactNode;
  scrollKey: string;
  children: ReactNode;
}
