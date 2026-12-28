import { type Navigator, type RouteId, SESSION_ROUTES } from '@japanize/router';
import { createContext, useCallback, useContext } from 'react';

export const NavigatorContext = createContext<Navigator | null>(null);

/** Pindah halaman lewat sini (bukan Link/navigate) supaya aturan sesi berlaku. */
export function useNavigator(): Navigator {
  const navigator = useContext(NavigatorContext);
  if (!navigator) throw new Error('useNavigator harus dipakai di dalam NavigatorContext');
  return navigator;
}

/** Buka halaman dari menu. Route sesi butuh id sesi baru agar parameternya sah. */
export function useOpenRoute(): (id: RouteId) => void {
  const navigator = useNavigator();
  return useCallback(
    (id: RouteId) => {
      if (SESSION_ROUTES.has(id)) navigator.go(id as 'quiz', { session: Date.now() });
      else navigator.go(id);
    },
    [navigator],
  );
}

/** Layar latihan: tanpa header, bottom nav, dan sidebar. Hasil quiz tampil di route `quiz`. */
export function isFocusRoute(id: RouteId): boolean {
  return SESSION_ROUTES.has(id) || id === 'kanaquiz';
}
