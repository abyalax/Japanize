import { useSyncExternalStore } from 'react';

export const SIDEBAR_VARIANTS = ['sidebar', 'floating', 'inset'] as const;
export type SidebarVariant = (typeof SIDEBAR_VARIANTS)[number];
export const SIDEBAR_VARIANT_KEY = 'japanize.sidebar';

export const SIDEBAR_COLLAPSIBLES = ['icon', 'offcanvas', 'none'] as const;
export type SidebarCollapsible = (typeof SIDEBAR_COLLAPSIBLES)[number];
export const SIDEBAR_COLLAPSIBLE_KEY = 'japanize.sidebar.collapsible';

function createChoice<T extends string>(key: string, values: readonly T[], fallback: T) {
  const listeners = new Set<() => void>();
  /** Hanya terisi saat penyimpanan diblokir, supaya pilihan tetap berlaku di sesi ini. */
  let unsaved: T | null = null;
  const read = (): T => {
    if (unsaved) return unsaved;
    try {
      const stored = localStorage.getItem(key);
      return values.find((value) => value === stored) ?? fallback;
    } catch {
      return fallback;
    }
  };
  const write = (value: T): void => {
    try {
      localStorage.setItem(key, value);
      unsaved = null;
    } catch {
      unsaved = value;
    }
    for (const listener of listeners) listener();
  };
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    window.addEventListener('storage', listener);
    return () => {
      listeners.delete(listener);
      window.removeEventListener('storage', listener);
    };
  };
  return (): [T, (value: T) => void] => [useSyncExternalStore(subscribe, read), write];
}

export const useSidebarVariant = createChoice(SIDEBAR_VARIANT_KEY, SIDEBAR_VARIANTS, 'sidebar');
export const useSidebarCollapsible = createChoice(SIDEBAR_COLLAPSIBLE_KEY, SIDEBAR_COLLAPSIBLES, 'icon');
