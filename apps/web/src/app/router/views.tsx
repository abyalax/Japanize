import { ROUTE_IDS, type RouteId, type RouteViews } from '@japanize/router';
import type { ComponentType } from 'react';
import { PlaceholderScreen } from '@/components/PlaceholderScreen';
import { Dashboard } from '@/features/dashboard/screens/Dashboard';
import { Settings } from '@/features/settings/screens/Settings';

/** Route yang sudah punya layar sendiri; sisanya placeholder. */
const SCREENS: Partial<Record<RouteId, ComponentType>> = { dashboard: Dashboard, settings: Settings };

function placeholder(id: RouteId): ComponentType {
  return () => <PlaceholderScreen key={id} id={id} />;
}

export const views = Object.fromEntries(ROUTE_IDS.map((id) => [id, SCREENS[id] ?? placeholder(id)])) as RouteViews;
