import { type ComponentProps, type CSSProperties, useCallback, useEffect, useMemo, useState } from 'react';
import { useSidebarCollapsible } from '@/lib/sidebarVariant';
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
  const [collapsible] = useSidebarCollapsible();
  const expanded = open || collapsible === 'none';

  // ganti breakpoint: drawer tidak boleh muncul lagi sendiri saat kembali ke layar kecil
  useEffect(() => {
    if (!isMobile) setOpenMobile(false);
  }, [isMobile]);

  const toggleSidebar = useCallback(() => {
    if (isMobile) setOpenMobile((value) => !value);
    else if (collapsible !== 'none') setOpen((value) => !value);
  }, [isMobile, collapsible]);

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
    () => ({ state: expanded ? 'expanded' : 'collapsed', isMobile, openMobile, setOpenMobile, toggleSidebar }),
    [expanded, isMobile, openMobile, toggleSidebar],
  );

  return (
    <SidebarContext.Provider value={value}>
      <div
        data-collapse-mode={collapsible}
        style={{ '--sidebar-width': WIDTH, ...style } as CSSProperties}
        className={cn(
          'group/sidebar-wrapper flex h-dvh w-full overflow-hidden has-[[data-variant=inset]]:bg-sidebar md:data-[collapse-mode=none]:[&_header_[aria-label="Open_menu"]]:invisible',
          className,
        )}
        {...props}
      />
    </SidebarContext.Provider>
  );
}
