import type { RouteId } from '@japanize/router';
import type { IconName } from '@/components/icons';

/** Sumber menu tunggal untuk bottom nav, drawer, dan sidebar desktop. */
export const NAV_GROUPS = ['Study', 'Characters', 'Progress', 'More'] as const;
export type NavGroup = (typeof NAV_GROUPS)[number];

export interface NavItem {
  id: RouteId;
  icon?: IconName;
  group?: NavGroup;
  /** posisi di bottom nav (0 = paling kiri) */
  bottom?: number;
  /** tombol bulat di tengah bottom nav */
  featured?: boolean;
}

export type BottomNavEntry = NavItem & { icon: IconName; bottom: number };

const inGroup = (group: NavGroup, ids: RouteId[]): NavItem[] => ids.map((id) => ({ id, group, icon: id as IconName }));

export const NAV_ITEMS: readonly NavItem[] = [
  { id: 'dashboard', icon: 'home', bottom: 0 },
  { id: 'words', icon: 'words', bottom: 1 },
  { id: 'quiz', icon: 'play', bottom: 2, featured: true },
  { id: 'review', icon: 'review', bottom: 3 },
  { id: 'stats', icon: 'stats', bottom: 4 },
  // label ditampilkan dari SHELL (lihat useShellText), jadi tidak disimpan di sini
  { id: 'learn', icon: 'learn', group: 'Study' },
  ...inGroup('Study', ['sentences', 'grammar', 'patterns']),
  { id: 'build', icon: 'build', group: 'Study' },
  ...inGroup('Study', ['translate', 'pola', 'listening']),
  { id: 'kana', icon: 'kana', group: 'Characters' },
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
