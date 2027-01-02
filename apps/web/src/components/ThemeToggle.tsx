import type { WebStringKey } from '@japanize/i18n';
import { useT, useWebUi } from '@/lib/i18n';
import { useTheme } from '@/lib/theme/context';
import { THEMES, type Theme } from '@/lib/theme/theme';
import { PillGroup } from './PillGroup';

const LABEL_KEY = { light: 'themeLight', dark: 'themeDark', system: 'themeSystem' } as const satisfies Record<
  Theme,
  WebStringKey
>;

export function ThemeToggle() {
  const t = useT();
  const ui = useWebUi();
  const { theme, setTheme } = useTheme();
  const options = THEMES.map((value) => ({ value, label: t(LABEL_KEY[value]) }));
  return <PillGroup label={ui.theme} options={options} value={theme} onChange={setTheme} />;
}
