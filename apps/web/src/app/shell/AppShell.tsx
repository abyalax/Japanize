import { routeFromPath } from '@japanize/router';
import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router';
import { BOTTOM_NAV, DESKTOP_SECTIONS, MOBILE_SECTIONS } from '@/app/navigation';
import { DesktopHeader, HomeHeader, PageHeader } from '@/components/AppHeader';
import { AppSidebar } from '@/components/AppSidebar';
import { BottomNav } from '@/components/BottomNav';
import { LoadingRows } from '@/components/States';
import { ThemeToggle } from '@/components/ThemeToggle';
import { SidebarInset, SidebarProvider, useSidebar } from '@/components/ui/sidebar';
import { AppLayout } from '@/layouts/AppLayout';
import { FocusLayout } from '@/layouts/FocusLayout';
import { useShellText } from '@/lib/i18n';
import { isFocusRoute, useBack, useOpenRoute } from '@/lib/navigation';
import { useSidebarCollapsible, useSidebarVariant } from '@/lib/sidebarVariant';
import { useReviewDue } from './useReviewDue';

/** Kerangka semua route: sidebar + layout biasa, atau layout fokus untuk sesi latihan. */
export function AppShell() {
  const { pathname } = useLocation();
  return (
    <SidebarProvider shortcut={!isFocusRoute(routeFromPath(pathname))}>
      <ShellContent />
    </SidebarProvider>
  );
}

function ShellContent() {
  const t = useShellText();
  const location = useLocation();
  const route = routeFromPath(location.pathname);
  const open = useOpenRoute();
  const { isMobile, toggleSidebar, setOpenMobile } = useSidebar();
  const [variant] = useSidebarVariant();
  const [collapsible] = useSidebarCollapsible();
  const reviewDue = useReviewDue(location.key);
  const back = useBack('dashboard');

  // drawer ditutup saat pindah halaman, termasuk lewat tombol back browser
  // biome-ignore lint/correctness/useExhaustiveDependencies: location.key adalah pemicunya
  useEffect(() => {
    setOpenMobile(false);
  }, [location.key, setOpenMobile]);

  // hanya isi halaman yang menunggu chunk; header dan bottom nav tetap tampil
  const page = (
    <Suspense
      fallback={
        <div className="px-4 py-5">
          <LoadingRows />
        </div>
      }
    >
      <Outlet />
    </Suspense>
  );

  if (isFocusRoute(route)) {
    return (
      <SidebarInset>
        <FocusLayout>{page}</FocusLayout>
      </SidebarInset>
    );
  }

  const home = () => open('dashboard');

  return (
    <>
      <AppSidebar
        sections={isMobile ? MOBILE_SECTIONS : DESKTOP_SECTIONS}
        active={route}
        variant={variant}
        collapsible={collapsible}
        reviewDue={reviewDue}
        onSelect={open}
        footer={isMobile ? <ThemeToggle /> : undefined}
      />
      <SidebarInset>
        <AppLayout
          scrollKey={location.pathname}
          header={
            !isMobile ? (
              <DesktopHeader
                title={route === 'dashboard' ? t.label(route) : t.title(route)}
                home={route === 'dashboard'}
                onToggle={collapsible === 'none' ? undefined : toggleSidebar}
              />
            ) : route === 'dashboard' ? (
              <HomeHeader onMenu={toggleSidebar} onSearch={() => open('search')} onHome={home} />
            ) : (
              <PageHeader title={t.title(route)} onBack={back} onMenu={toggleSidebar} />
            )
          }
          bottomNav={<BottomNav items={BOTTOM_NAV} active={route} onSelect={open} reviewDue={reviewDue} />}
        >
          {page}
        </AppLayout>
      </SidebarInset>
    </>
  );
}
