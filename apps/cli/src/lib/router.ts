import type { Screen } from '../command/types.js';

export const ROUTES = [
  'dashboard',
  'words',
  'sentences',
  'kana',
  'kanaquiz',
  'kanji',
  'grammar',
  'review',
  'stats',
  'settings',
  'help',
  'quiz',
  'weak',
  'history',
  'patterns',
  'build',
  'translate',
  'gstats',
  'pola',
  'learn',
  'search',
] as const satisfies readonly Screen[];

export type RouteId = (typeof ROUTES)[number];
export interface RouteResolution {
  route: RouteId;
  matched: boolean;
}

export function resolveRoute(value: string): RouteResolution {
  const route = value.trim().replace(/^\/+/, '').toLowerCase();
  return ROUTES.includes(route as RouteId) ? { route: route as RouteId, matched: true } : { route: 'dashboard', matched: false };
}

export class ApplicationRouter {
  private entries: RouteId[];
  private cursor: number;

  constructor(initial: RouteId = 'dashboard') {
    this.entries = [initial];
    this.cursor = 0;
  }

  get current(): RouteId {
    return this.entries[this.cursor] ?? 'dashboard';
  }
  get canGoBack(): boolean {
    return this.cursor > 0;
  }
  get canGoForward(): boolean {
    return this.cursor < this.entries.length - 1;
  }
  get history(): readonly RouteId[] {
    return this.entries;
  }

  navigate(value: string): RouteResolution {
    const result = resolveRoute(value);
    if (!result.matched) return result;
    if (result.route !== this.current) {
      this.entries = [...this.entries.slice(0, this.cursor + 1), result.route];
      this.cursor = this.entries.length - 1;
    }
    return result;
  }

  back(): RouteId {
    if (this.canGoBack) this.cursor -= 1;
    return this.current;
  }
  forward(): RouteId {
    if (this.canGoForward) this.cursor += 1;
    return this.current;
  }
}
