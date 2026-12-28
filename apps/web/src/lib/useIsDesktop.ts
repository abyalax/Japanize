import { useSyncExternalStore } from 'react';

/** Sejalan dengan breakpoint `md` Tailwind. */
export const DESKTOP_QUERY = '(min-width: 768px)';

function subscribe(onChange: () => void): () => void {
  const media = window.matchMedia?.(DESKTOP_QUERY);
  media?.addEventListener('change', onChange);
  return () => media?.removeEventListener('change', onChange);
}

/** Mobile-first: tanpa matchMedia dianggap layar kecil. */
export function useIsDesktop(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia?.(DESKTOP_QUERY).matches ?? false);
}
