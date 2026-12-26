import type { ComponentType } from 'react';
import type { RouteObject } from 'react-router';
import { PATHS, ROUTE_IDS, type RouteId } from './routes';

export type RouteViews = Record<RouteId, ComponentType>;

export function buildRoutes(o: { views: RouteViews; Layout: ComponentType; ErrorView: ComponentType }): RouteObject[] {
  const { views, Layout, ErrorView } = o;
  const children: RouteObject[] = ROUTE_IDS.map((id) => {
    const route = { Component: views[id], ErrorBoundary: ErrorView };
    return id === 'dashboard' ? { ...route, index: true } : { ...route, path: id };
  });
  return [{ path: PATHS.dashboard, Component: Layout, ErrorBoundary: ErrorView, children }];
}
