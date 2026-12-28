import type { RouteId } from '@japanize/router';
import type { ReactNode } from 'react';
import type { SidebarVariant } from '@/lib/sidebarVariant';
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
  items: readonly { id: RouteId; label: string }[];
}

export interface AppSidebarProps {
  sections: readonly SidebarSection[];
  active: RouteId;
  variant: SidebarVariant;
  onSelect: (id: RouteId) => void;
  footer?: ReactNode;
}

export function AppSidebar({ sections, active, variant, onSelect, footer }: AppSidebarProps) {
  const { setOpenMobile } = useSidebar();
  // drawer juga ditutup saat memilih halaman yang sedang dibuka
  const select = (id: RouteId) => {
    setOpenMobile(false);
    onSelect(id);
  };
  return (
    <Sidebar variant={variant}>
      <SidebarHeader>
        <LogoButton onClick={() => select('dashboard')} />
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label="Menu" className="space-y-3">
          {sections.map((section) => (
            <div key={section.label ?? 'main'}>
              {section.label && <SidebarGroupLabel>{section.label}</SidebarGroupLabel>}
              <SidebarMenu aria-label={section.label}>
                {section.items.map((item) => (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton isActive={item.id === active} onClick={() => select(item.id)}>
                      {item.label}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </div>
          ))}
        </nav>
      </SidebarContent>
      {footer && <SidebarFooter>{footer}</SidebarFooter>}
    </Sidebar>
  );
}
