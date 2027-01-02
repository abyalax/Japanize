/**
 * shadcn Sidebar (registry v3, new-york), dipangkas ke bagian yang dipakai. Perbedaan dari aslinya:
 * tanpa cookie, Rail, dan Tooltip (rail ikon memakai title bawaan); drawer 300px; sidebar yang
 * ditutup diberi `inert` agar tidak bisa difokus.
 */
import { type ComponentProps, useRef } from 'react';
import { useWebUi } from '@/lib/i18n';
import type { SidebarCollapsible, SidebarVariant } from '@/lib/sidebarVariant';
import { cn } from '@/lib/utils';
import { Sheet, SheetContent, SheetTitle } from './sheet';
import { useSidebar } from './sidebar-context';

export { useSidebar } from './sidebar-context';
export { SidebarProvider } from './sidebar-provider';

function MobileSidebar({ children }: { children: ComponentProps<'div'>['children'] }) {
  const ui = useWebUi();
  const { openMobile, setOpenMobile } = useSidebar();
  // dibuka tanpa Dialog.Trigger, jadi fokus asal dikembalikan sendiri
  const opener = useRef<Element | null>(null);
  return (
    <Sheet open={openMobile} onOpenChange={setOpenMobile}>
      <SheetContent
        data-sidebar="sidebar"
        data-mobile="true"
        className="w-[300px] max-w-[85vw] bg-sidebar text-sidebar-foreground"
        onOpenAutoFocus={() => {
          opener.current = document.activeElement;
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (opener.current instanceof HTMLElement) opener.current.focus();
        }}
      >
        <SheetTitle className="sr-only">{ui.menu}</SheetTitle>
        <div className="flex h-full w-full flex-col pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]">
          {children}
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function Sidebar({
  variant = 'sidebar',
  className,
  collapsible = 'offcanvas',
  children,
  ...props
}: ComponentProps<'div'> & { variant?: SidebarVariant; collapsible?: SidebarCollapsible }) {
  const { isMobile, state } = useSidebar();
  if (isMobile) return <MobileSidebar>{children}</MobileSidebar>;

  const collapsed = state === 'collapsed';
  return (
    <div
      className="group peer hidden text-sidebar-foreground md:block"
      data-state={state}
      data-collapsible={collapsed ? collapsible : ''}
      data-variant={variant}
    >
      {/* ruang yang ditempati sidebar di layout */}
      <div className="h-full w-[--sidebar-width] transition-[width] duration-200 ease-linear group-data-[collapsible=offcanvas]:w-0 group-data-[collapsible=icon]:w-16 group-data-[collapsible=icon]:group-data-[variant=floating]:w-20 group-data-[collapsible=icon]:group-data-[variant=inset]:w-20 motion-reduce:transition-none" />
      <div
        inert={collapsed && collapsible === 'offcanvas'}
        className={cn(
          'fixed inset-y-0 left-0 z-10 hidden w-[--sidebar-width] transition-[left] duration-200 ease-linear group-data-[collapsible=offcanvas]:left-[calc(var(--sidebar-width)*-1)] motion-reduce:transition-none md:flex',
          'group-data-[collapsible=icon]:w-16 group-data-[collapsible=icon]:group-data-[variant=floating]:w-20 group-data-[collapsible=icon]:group-data-[variant=inset]:w-20',
          variant === 'sidebar' && 'border-r border-sidebar-border',
          variant !== 'sidebar' && 'p-2',
          className,
        )}
        {...props}
      >
        <div
          data-sidebar="sidebar"
          className="flex h-full w-full flex-col bg-sidebar group-data-[variant=floating]:rounded-lg group-data-[variant=floating]:border group-data-[variant=floating]:border-sidebar-border group-data-[variant=floating]:shadow-lg"
        >
          {children}
        </div>
      </div>
    </div>
  );
}

/** Harus saudara setelah <Sidebar> (memakai selector `peer`). `<main>`-nya ada di layout. */
export function SidebarInset({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'relative flex min-h-0 min-w-0 flex-1 flex-col',
        'md:peer-data-[variant=inset]:m-2 md:peer-data-[variant=inset]:ml-0 md:peer-data-[variant=inset]:overflow-hidden md:peer-data-[variant=inset]:rounded-xl md:peer-data-[variant=inset]:border md:peer-data-[variant=inset]:border-border md:peer-data-[variant=inset]:bg-bg md:peer-data-[variant=inset]:shadow md:peer-data-[state=collapsed]:peer-data-[variant=inset]:ml-2',
        className,
      )}
      {...props}
    />
  );
}
