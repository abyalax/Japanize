import { useSyncExternalStore } from 'react';

export const SIDEBAR_VARIANTS = ['sidebar', 'floating', 'inset'] as const;
export type SidebarVariant = (typeof SIDEBAR_VARIANTS)[number];
export const SIDEBAR_VARIANT_KEY = 'japanize.sidebar';

const listeners = new Set<() => void>();
/** Hanya terisi saat penyimpanan diblokir, supaya pilihan tetap berlaku di sesi ini. */
let unsaved: SidebarVariant | null = null;

function read(): SidebarVariant {
  if (unsaved) return unsaved;
  try {
    const stored = localStorage.getItem(SIDEBAR_VARIANT_KEY);
    return SIDEBAR_VARIANTS.find((variant) => variant === stored) ?? 'sidebar';
  } catch {
    return 'sidebar';
  }
}

function write(variant: SidebarVariant): void {
  try {
    localStorage.setItem(SIDEBAR_VARIANT_KEY, variant);
    unsaved = null;
  } catch {
    unsaved = variant;
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

export function useSidebarVariant(): [SidebarVariant, (variant: SidebarVariant) => void] {
  return [useSyncExternalStore(subscribe, read), write];
}
