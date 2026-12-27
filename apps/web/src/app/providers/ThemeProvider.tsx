import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { ThemeContext } from '@/lib/theme/context';
import { applyTheme, DARK_QUERY, readStoredTheme, storeTheme, type Theme } from '@/lib/theme/theme';

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(readStoredTheme);

  useEffect(() => {
    storeTheme(theme);
    if (theme !== 'system') {
      applyTheme(theme === 'dark');
      return;
    }
    const media = window.matchMedia(DARK_QUERY);
    const sync = () => applyTheme(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, [theme]);

  const state = useMemo(() => ({ theme, setTheme }), [theme]);
  return <ThemeContext.Provider value={state}>{children}</ThemeContext.Provider>;
}
