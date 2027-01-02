import { useWebUi } from '@/lib/i18n';
import { useTheme } from '@/lib/theme/context';
import { THEMES, type Theme } from '@/lib/theme/theme';
import { PillGroup } from './PillGroup';

const LABELS: Record<Theme, string> = { light: 'Light', dark: 'Dark', system: 'System' };
const OPTIONS = THEMES.map((value) => ({ value, label: LABELS[value] }));

export function ThemeToggle() {
  const ui = useWebUi();
  const { theme, setTheme } = useTheme();
  return <PillGroup label={ui.theme} options={OPTIONS} value={theme} onChange={setTheme} />;
}
