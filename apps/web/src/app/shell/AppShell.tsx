import { routeFromPath } from '@japanize/router';
import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router';
import { BOTTOM_NAV, DESKTOP_SECTIONS, MOBILE_SECTIONS } from '@/app/navigation';
import { HomeHeader, PageHeader } from '@/components/AppHeader';
import { AppSidebar } from '@/components/AppSidebar';
import { BottomNav } from '@/components/BottomNav';
import { ThemeToggle } from '@/components/ThemeToggle';
import { SidebarInset, SidebarProvider, useSidebar } from '@/components/ui/sidebar';
import { AppLayout } from '@/layouts/AppLayout';
import { FocusLayout } from '@/layouts/FocusLayout';
import { isFocusRoute, useNavigator, useOpenRoute } from '@/lib/navigation';
import { ROUTE_TITLES } from '@/lib/routeTitles';
import { useSidebarVariant } from '@/lib/sidebarVariant';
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
  const location = useLocation();
  const route = routeFromPath(location.pathname);
  const navigator = useNavigator();
  const open = useOpenRoute();
  const { isMobile, toggleSidebar, setOpenMobile } = useSidebar();
  const [variant] = useSidebarVariant();
  const reviewDue = useReviewDue(location.key);

  // drawer ditutup saat pindah halaman, termasuk lewat tombol back browser
  // biome-ignore lint/correctness/useExhaustiveDependencies: location.key adalah pemicunya
  useEffect(() => {
    setOpenMobile(false);
  }, [location.key, setOpenMobile]);

  if (isFocusRoute(route)) {
    return (
      <SidebarInset>
        <FocusLayout>
          <Outlet />
        </FocusLayout>
      </SidebarInset>
    );
  }

  const home = () => open('dashboard');
  // dibuka langsung lewat URL: tidak ada history, jadi back menuju dashboard
  const back = () => {
    const index = (window.history.state as { idx?: number } | null)?.idx;
    const canGoBack = index === undefined ? location.key !== 'default' : index > 0;
    if (canGoBack) navigator.back();
    else home();
  };

  return (
    <>
      <AppSidebar
        sections={isMobile ? MOBILE_SECTIONS : DESKTOP_SECTIONS}
        active={route}
        variant={variant}
        onSelect={open}
        footer={<ThemeToggle />}
      />
      <SidebarInset>
        <AppLayout
          scrollKey={location.pathname}
          header={
            route === 'dashboard' ? (
              <HomeHeader onMenu={toggleSidebar} onSearch={() => open('search')} onHome={home} />
            ) : (
              <PageHeader title={ROUTE_TITLES[route]} onBack={back} onMenu={toggleSidebar} />
            )
          }
          bottomNav={<BottomNav items={BOTTOM_NAV} active={route} onSelect={open} reviewDue={reviewDue} />}
        >
          <Outlet />
        </AppLayout>
      </SidebarInset>
    </>
  );
}
