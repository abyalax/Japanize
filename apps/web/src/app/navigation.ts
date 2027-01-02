import type { RouteId } from '@japanize/router';
import type { IconName } from '@/components/icons';
import { ROUTE_TITLES } from '@/lib/routeTitles';

/** Sumber menu tunggal untuk bottom nav, drawer, dan sidebar desktop. */
export const NAV_GROUPS = ['Study', 'Characters', 'Progress', 'More'] as const;
export type NavGroup = (typeof NAV_GROUPS)[number];

export interface NavItem {
  id: RouteId;
  label: string;
  icon?: IconName;
  group?: NavGroup;
  /** posisi di bottom nav (0 = paling kiri) */
  bottom?: number;
  /** tombol bulat di tengah bottom nav */
  featured?: boolean;
}

export type BottomNavEntry = NavItem & { icon: IconName; bottom: number };

const inGroup = (group: NavGroup, ids: RouteId[]): NavItem[] =>
  ids.map((id) => ({ id, group, label: ROUTE_TITLES[id], icon: id as IconName }));

export const NAV_ITEMS: readonly NavItem[] = [
  { id: 'dashboard', label: 'Home', icon: 'home', bottom: 0 },
  { id: 'words', label: 'Words', icon: 'words', bottom: 1 },
  { id: 'quiz', label: 'Quiz', icon: 'play', bottom: 2, featured: true },
  { id: 'review', label: 'Review', icon: 'review', bottom: 3 },
  { id: 'stats', label: 'Stats', icon: 'stats', bottom: 4 },
  // label di drawer lebih pendek daripada judul halaman untuk dua item ini (mengikuti artboard)
  { id: 'learn', label: 'Learn', icon: 'learn', group: 'Study' },
  ...inGroup('Study', ['sentences', 'grammar', 'patterns']),
  { id: 'build', label: 'Build', icon: 'build', group: 'Study' },
  ...inGroup('Study', ['translate', 'pola', 'listening']),
  { id: 'kana', label: 'Kana', icon: 'kana', group: 'Characters' },
  ...inGroup('Characters', ['kanaquiz', 'kanji']),
  ...inGroup('Progress', ['history', 'weak', 'gstats']),
  ...inGroup('More', ['search', 'settings', 'help']),
];

export const BOTTOM_NAV: readonly BottomNavEntry[] = NAV_ITEMS.filter(
  (item): item is BottomNavEntry => item.bottom !== undefined && item.icon !== undefined,
).sort((a, b) => a.bottom - b.bottom);

const DRAWER_SECTIONS = NAV_GROUPS.map((group) => ({ label: group, items: NAV_ITEMS.filter((item) => item.group === group) }));

/** Di desktop bottom nav hilang, jadi isinya ikut naik ke sidebar. */
export const DESKTOP_SECTIONS = [{ label: undefined, items: BOTTOM_NAV }, ...DRAWER_SECTIONS];
export const MOBILE_SECTIONS = DRAWER_SECTIONS;
