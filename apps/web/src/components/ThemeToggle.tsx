import { useTheme } from '@/lib/theme/context';
import { THEMES, type Theme } from '@/lib/theme/theme';
import { cn } from '@/lib/utils';

const LABELS: Record<Theme, string> = { light: 'Light', dark: 'Dark', system: 'System' };

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  return (
    <fieldset className="flex gap-2">
      <legend className="sr-only">Theme</legend>
      {THEMES.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={theme === option}
          onClick={() => setTheme(option)}
          className={cn('pill-btn h-11 flex-1 rounded-xl text-xs', theme === option && 'selected')}
        >
          {LABELS[option]}
        </button>
      ))}
    </fieldset>
  );
}
