import type { AppServices } from '../../shell/services';

type AppServicesInput = Omit<AppServices, 'contentWidth' | 'sidebarActive'> & {
  columns: number;
  sidebarFocused: boolean;
};

export function createAppServices({ columns, sidebarFocused, ...services }: AppServicesInput): AppServices {
  return {
    ...services,
    contentWidth: Math.max(1, columns - (services.sidebarVisible ? services.sidebarWidth : 0)),
    // While the sidebar has focus, keys belong to it rather than the palette or screen.
    sidebarActive: services.sidebarVisible && sidebarFocused && services.meta.keys !== 'screen',
  };
}
