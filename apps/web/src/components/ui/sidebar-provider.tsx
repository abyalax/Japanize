import { type ComponentProps, type CSSProperties, useCallback, useEffect, useMemo, useState } from 'react';
import { useIsDesktop } from '@/lib/useIsDesktop';
import { cn } from '@/lib/utils';
import { SidebarContext, type SidebarState } from './sidebar-context';

const WIDTH = '16rem';
const SHORTCUT = 'b';

export function SidebarProvider({
  shortcut = true,
  className,
  style,
  ...props
}: ComponentProps<'div'> & { /** Ctrl/Cmd+B */ shortcut?: boolean }) {
  const isMobile = !useIsDesktop();
  const [openMobile, setOpenMobile] = useState(false);
  const [open, setOpen] = useState(true);

  // ganti breakpoint: drawer tidak boleh muncul lagi sendiri saat kembali ke layar kecil
  useEffect(() => {
    if (!isMobile) setOpenMobile(false);
  }, [isMobile]);

  const toggleSidebar = useCallback(() => {
    if (isMobile) setOpenMobile((value) => !value);
    else setOpen((value) => !value);
  }, [isMobile]);

  useEffect(() => {
    if (!shortcut) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== SHORTCUT || !(event.ctrlKey || event.metaKey) || event.repeat) return;
      event.preventDefault();
      toggleSidebar();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shortcut, toggleSidebar]);

  const value = useMemo<SidebarState>(
    () => ({ state: open ? 'expanded' : 'collapsed', isMobile, openMobile, setOpenMobile, toggleSidebar }),
    [open, isMobile, openMobile, toggleSidebar],
  );

  return (
    <SidebarContext.Provider value={value}>
      <div
        style={{ '--sidebar-width': WIDTH, ...style } as CSSProperties}
        className={cn('group/sidebar-wrapper flex h-dvh w-full overflow-hidden has-[[data-variant=inset]]:bg-sidebar', className)}
        {...props}
      />
    </SidebarContext.Provider>
  );
}
