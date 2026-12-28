import { IconButton } from './Button';
import { LogoButton } from './Logo';

const BAR =
  'flex h-[calc(4rem+env(safe-area-inset-top))] shrink-0 items-center justify-between gap-3 border-b border-border bg-surface px-4 pt-[env(safe-area-inset-top)]';

export function HomeHeader({ onMenu, onSearch, onHome }: { onMenu: () => void; onSearch: () => void; onHome: () => void }) {
  return (
    <header className={BAR}>
      <IconButton icon="menu" label="Open menu" onClick={onMenu} />
      <h1 className="sr-only">Japanize</h1>
      <LogoButton onClick={onHome} />
      <IconButton icon="search" label="Search" onClick={onSearch} />
    </header>
  );
}

export function PageHeader({ title, onBack, onMenu }: { title: string; onBack: () => void; onMenu: () => void }) {
  return (
    <header className={BAR}>
      <IconButton icon="back" label="Back" onClick={onBack} />
      <h1 className="min-w-0 truncate text-base font-semibold text-primary">{title}</h1>
      <IconButton icon="menu" label="Open menu" onClick={onMenu} />
    </header>
  );
}
