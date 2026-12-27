import type { Navigator } from '@japanize/router';
import { createContext, useContext } from 'react';

export const NavigatorContext = createContext<Navigator | null>(null);

/** Pindah halaman lewat sini (bukan Link/navigate) supaya aturan sesi berlaku. */
export function useNavigator(): Navigator {
  const navigator = useContext(NavigatorContext);
  if (!navigator) throw new Error('useNavigator harus dipakai di dalam NavigatorContext');
  return navigator;
}
