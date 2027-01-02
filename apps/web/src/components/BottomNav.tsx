import { WEB_TEXT } from '@japanize/i18n';
import type { RouteId } from '@japanize/router';
import { useMessages, useShellText, useWebUi } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { Icon, type IconName } from './icons';

export interface BottomNavItem {
  id: RouteId;
  label: string;
  icon: IconName;
  featured?: boolean;
}

export interface BottomNavProps {
  items: readonly BottomNavItem[];
  active: RouteId;
  onSelect: (id: RouteId) => void;
  /** titik notifikasi di Review */
  reviewDue?: boolean;
}

export function BottomNav({ items, active, onSelect, reviewDue = false }: BottomNavProps) {
  const ui = useWebUi();
  const text = useMessages(WEB_TEXT);
  const t = useShellText();
  return (
    <nav
      aria-label={ui.navPrimary}
      className="grid shrink-0 grid-cols-5 items-end border-t border-border bg-surface px-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-1 md:hidden"
    >
      {items.map((item) => {
        const current = item.id === active;
        const dot = reviewDue && item.id === 'review';
        return (
          <button
            key={item.id}
            type="button"
            aria-current={current ? 'page' : undefined}
            onClick={() => onSelect(item.id)}
            className={cn(
              'relative flex flex-col items-center rounded-xl text-xs',
              item.featured ? '-mt-7 font-semibold text-primary' : 'h-12 justify-center font-medium',
              !item.featured && (current ? 'text-primary' : 'text-muted-foreground'),
            )}
          >
            {item.featured ? (
              // border-solid: .btn-primary memasang `border: none`
              <span className="btn-primary flex h-16 w-16 items-center justify-center rounded-full border-4 border-solid border-surface">
                <Icon name={item.icon} />
              </span>
            ) : (
              <Icon name={item.icon} />
            )}
            {t.label(item.id)}
            {dot && <span data-testid="review-dot" className="absolute right-4 top-0 h-2 w-2 rounded-full bg-error-border" />}
            {dot && <span className="sr-only">({text.itemsDue})</span>}
          </button>
        );
      })}
    </nav>
  );
}
