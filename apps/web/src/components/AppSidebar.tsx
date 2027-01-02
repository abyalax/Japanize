import type { RouteId } from '@japanize/router';
import { type ReactNode, useState } from 'react';
import { useShellText, useT, useWebUi } from '@/lib/i18n';
import type { SidebarCollapsible, SidebarVariant } from '@/lib/sidebarVariant';
import { Icon, type IconName } from './icons';
import { LogoButton } from './Logo';
import { Sidebar, useSidebar } from './ui/sidebar';
import {
  SidebarContent,
  SidebarFooter,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from './ui/sidebar-menu';

export interface SidebarSection {
  label?: string;
  items: readonly { id: RouteId; icon?: IconName }[];
}

export interface AppSidebarProps {
  sections: readonly SidebarSection[];
  active: RouteId;
  variant: SidebarVariant;
  collapsible?: SidebarCollapsible;
  /** ada kartu jatuh tempo: tampilkan penanda di Review */
  reviewDue?: boolean;
  onSelect: (id: RouteId) => void;
  footer?: ReactNode;
}

export function AppSidebar({ sections, active, variant, collapsible, reviewDue = false, onSelect, footer }: AppSidebarProps) {
  const t = useT();
  const ui = useWebUi();
  const shell = useShellText();
  const { setOpenMobile, isMobile, state } = useSidebar();
  const rail = !isMobile && state === 'collapsed' && collapsible === 'icon';
  const [closed, setClosed] = useState<readonly string[]>([]);
  const toggle = (label: string) =>
    setClosed((list) => (list.includes(label) ? list.filter((item) => item !== label) : [...list, label]));
  // drawer juga ditutup saat memilih halaman yang sedang dibuka
  const select = (id: RouteId) => {
    setOpenMobile(false);
    onSelect(id);
  };
  return (
    <Sidebar variant={variant} collapsible={collapsible}>
      <SidebarHeader>
        <LogoButton onClick={() => select('dashboard')} />
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label={ui.menu} className="space-y-3">
          {sections.map((section) => {
            const { label } = section;
            // di rail semua item tetap tampil, karena label grupnya tidak bisa diklik
            const hidden = !rail && label !== undefined && closed.includes(label);
            return (
              <div key={label ?? 'main'}>
                {label &&
                  (isMobile ? (
                    <SidebarGroupLabel>{shell.group(label)}</SidebarGroupLabel>
                  ) : rail ? (
                    <hr className="my-2 border-sidebar-border" />
                  ) : (
                    <button
                      type="button"
                      aria-expanded={!hidden}
                      onClick={() => toggle(label)}
                      className="mb-1 flex w-full items-center justify-between rounded-lg px-3 text-xs font-semibold text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
                    >
                      {shell.group(label)}
                      <span aria-hidden="true">{hidden ? '▸' : '▾'}</span>
                    </button>
                  ))}
                {!hidden && (
                  <SidebarMenu aria-label={label && shell.group(label)}>
                    {section.items.map((item) => {
                      const due = item.id === 'review' && reviewDue;
                      return (
                        <SidebarMenuItem key={item.id}>
                          <SidebarMenuButton
                            isActive={item.id === active}
                            title={rail ? shell.label(item.id) : undefined}
                            aria-description={due ? t('cardsDue') : undefined}
                            onClick={() => select(item.id)}
                          >
                            {!isMobile && item.icon && <Icon name={item.icon} size={16} />}
                            <span className={rail ? 'sr-only' : undefined}>{shell.label(item.id)}</span>
                            {due && !rail && (
                              <span aria-hidden="true" className="ml-auto size-2 rounded-full bg-sidebar-primary" />
                            )}
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      );
                    })}
                  </SidebarMenu>
                )}
              </div>
            );
          })}
        </nav>
      </SidebarContent>
      {footer && <SidebarFooter>{footer}</SidebarFooter>}
    </Sidebar>
  );
}
