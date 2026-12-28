import { ROUTE_IDS, type RouteId, type RouteViews } from '@japanize/router';
import type { ComponentType } from 'react';
import { PlaceholderScreen } from '@/components/PlaceholderScreen';
import { Dashboard } from '@/features/dashboard/screens/Dashboard';
import { Quiz } from '@/features/quiz/screens/Quiz';
import { Search } from '@/features/search/screens/Search';
import { Settings } from '@/features/settings/screens/Settings';
import { Words } from '@/features/words/screens/Words';

/** Route yang sudah punya layar sendiri; sisanya placeholder. */
const SCREENS: Partial<Record<RouteId, ComponentType>> = {
  dashboard: Dashboard,
  quiz: Quiz,
  words: Words,
  search: Search,
  settings: Settings,
};

function placeholder(id: RouteId): ComponentType {
  return () => <PlaceholderScreen key={id} id={id} />;
}

export const views = Object.fromEntries(ROUTE_IDS.map((id) => [id, SCREENS[id] ?? placeholder(id)])) as RouteViews;
