import { useWebUi } from '@/lib/i18n';
import { useTheme } from '@/lib/theme/context';
import { IconButton } from './Button';
import { Icon } from './icons';
import { LogoButton } from './Logo';

const BAR =
  'flex h-[calc(4rem+env(safe-area-inset-top))] shrink-0 items-center justify-between gap-3 border-b border-border bg-surface px-4 pt-[env(safe-area-inset-top)]';

export function HomeHeader({ onMenu, onSearch, onHome }: { onMenu: () => void; onSearch: () => void; onHome: () => void }) {
  const ui = useWebUi();
  return (
    <header className={BAR}>
      <IconButton icon="menu" label={ui.openMenu} onClick={onMenu} />
      <LogoButton onClick={onHome} />
      <IconButton icon="search" label={ui.search} onClick={onSearch} />
    </header>
  );
}

export function PageHeader({ title, onBack, onMenu }: { title: string; onBack: () => void; onMenu: () => void }) {
  const ui = useWebUi();
  return (
    <header className={BAR}>
      <IconButton icon="back" label={ui.back} onClick={onBack} />
      <h1 className="min-w-0 truncate text-base font-semibold text-primary">{title}</h1>
      <IconButton icon="menu" label={ui.openMenu} onClick={onMenu} />
    </header>
  );
}

/** Navbar desktop: tombol sidebar (tidak ada saat collapsible = none), judul halaman, dan ganti theme. */
export function DesktopHeader({ title, home, onToggle }: { title: string; home: boolean; onToggle?: () => void }) {
  const ui = useWebUi();
  const { setTheme } = useTheme();
  // di dashboard, h1 sudah dipakai isi halaman
  const Title = home ? 'h2' : 'h1';
  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-3 pr-4 pl-2">
      <div className="flex min-w-0 items-center gap-3">
        {onToggle && <IconButton icon="panel" label={ui.toggleSidebar} onClick={onToggle} />}
        <Title className="truncate text-base font-semibold text-primary">{title}</Title>
      </div>
      <button
        type="button"
        aria-label={ui.toggleTheme}
        title={ui.toggleTheme}
        onClick={() => setTheme(document.documentElement.classList.contains('dark') ? 'light' : 'dark')}
        className="btn-secondary flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
      >
        <span className="dark:hidden">
          <Icon name="moon" />
        </span>
        <span className="hidden dark:block">
          <Icon name="sun" />
        </span>
      </button>
    </header>
  );
}
