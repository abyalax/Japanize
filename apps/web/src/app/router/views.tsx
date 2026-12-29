import { ROUTE_IDS, type RouteId, type RouteViews } from '@japanize/router';
import type { ComponentType } from 'react';
import { PlaceholderScreen } from '@/components/PlaceholderScreen';
import { Dashboard } from '@/features/dashboard/screens/Dashboard';
import { Build } from '@/features/grammar/screens/Build';
import { GrammarHub } from '@/features/grammar/screens/GrammarHub';
import { GrammarStats } from '@/features/grammar/screens/GrammarStats';
import { Patterns } from '@/features/grammar/screens/Patterns';
import { Pola } from '@/features/grammar/screens/Pola';
import { Translate } from '@/features/grammar/screens/Translate';
import { History } from '@/features/progress/screens/History';
import { Review } from '@/features/progress/screens/Review';
import { Stats } from '@/features/progress/screens/Stats';
import { Weak } from '@/features/progress/screens/Weak';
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
  review: Review,
  stats: Stats,
  weak: Weak,
  history: History,
  grammar: GrammarHub,
  patterns: Patterns,
  build: Build,
  translate: Translate,
  pola: Pola,
  gstats: GrammarStats,
};

function placeholder(id: RouteId): ComponentType {
  return () => <PlaceholderScreen key={id} id={id} />;
}

export const views = Object.fromEntries(ROUTE_IDS.map((id) => [id, SCREENS[id] ?? placeholder(id)])) as RouteViews;
