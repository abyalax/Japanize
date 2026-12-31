/** Bagian isi shadcn Sidebar; ukuran mengikuti artboard `Sidebar`. */
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export function SidebarHeader({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-sidebar="header"
      className={cn('p-4 pb-0 group-data-[collapsible=icon]:overflow-hidden group-data-[collapsible=icon]:px-3', className)}
      {...props}
    />
  );
}

export function SidebarContent({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-sidebar="content"
      className={cn('min-h-0 flex-1 space-y-3 overflow-y-auto p-4 group-data-[collapsible=icon]:px-2', className)}
      {...props}
    />
  );
}

export function SidebarFooter({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-sidebar="footer"
      className={cn('border-t border-sidebar-border px-3 py-4 group-data-[collapsible=icon]:hidden', className)}
      {...props}
    />
  );
}

export function SidebarGroupLabel({ className, ...props }: ComponentProps<'p'>) {
  return (
    <p data-sidebar="group-label" className={cn('mb-1 px-3 text-xs font-semibold text-muted-foreground', className)} {...props} />
  );
}

export function SidebarMenu(props: ComponentProps<'ul'>) {
  return <ul data-sidebar="menu" {...props} />;
}

export function SidebarMenuItem(props: ComponentProps<'li'>) {
  return <li data-sidebar="menu-item" {...props} />;
}

export function SidebarMenuButton({ isActive = false, className, ...props }: ComponentProps<'button'> & { isActive?: boolean }) {
  return (
    <button
      type="button"
      data-sidebar="menu-button"
      data-active={isActive}
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        'flex h-11 w-full items-center gap-2.5 rounded-xl px-3 md:h-8 md:flex-none group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 text-left text-sm font-medium outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sidebar-ring data-[active=true]:bg-sidebar-accent data-[active=true]:font-semibold data-[active=true]:text-sidebar-primary',
        className,
      )}
      {...props}
    />
  );
}
