import {
  type DashboardPolicy,
  DEFAULT_LABELS,
  DEFAULT_POLICY,
  type Granularity,
  type Labels,
  type LaunchSpec,
  type ReportId,
} from '../model';
import type { Clock, DashboardSources } from '../ports';
import { createRegistry } from '../reports/registry';
import { sessionView } from '../reports/session';
import { asOfLabel } from '../reports/shared';
import type { ReportContext, ReportProvider } from '../reports/types';
import type { ReportView } from '../view/types';
import { serialize, summarize } from './serialize';
import { createSnapshot } from './snapshot';

export type DashboardEvent =
  | { type: 'tab'; dir: 1 | -1 }
  | { type: 'goto'; report: ReportId }
  | { type: 'granularity'; value?: Granularity }
  | { type: 'select'; delta: number }
  | { type: 'page'; delta: number }
  | { type: 'open' }
  | { type: 'refresh' }
  | { type: 'back' };

export interface DashboardTab {
  id: ReportId;
  label: string;
  hotkey?: string;
  status: 'ready' | 'unavailable';
  active: boolean;
}

export interface DashboardState {
  report: ReportId;
  granularity: Granularity;
  selection: number;
  asOf: string;
  stale: boolean;
  /** true saat detail sesi terbuka (Esc menutupnya) */
  detail: boolean;
}

export interface DashboardDeps {
  sources: DashboardSources;
  providers?: ReportProvider[];
  policy?: Partial<DashboardPolicy>;
  labels?: Partial<Labels>;
  now?: Clock;
  /** konvensi `Date.getTimezoneOffset()` */
  tzOffsetMinutes?: number;
  initial?: { report?: ReportId; granularity?: Granularity };
}

export interface DashboardEngine {
  tabs(): DashboardTab[];
  state(): DashboardState;
  /** identitas untuk baris judul di semua tab */
  profile(): { handle?: string; level?: string };
  view(): ReportView;
  dispatch(event: DashboardEvent): void;
  /** Enter pada baris terpilih: perintah yang harus dijalankan host, atau null */
  activate(): LaunchSpec | null;
  summary(): { today: string; streak: string; due: string };
  toJSON(report?: ReportId): Record<string, unknown>;
}

const GRANULARITIES: readonly Granularity[] = ['daily', 'weekly', 'monthly'];

function tabsOf(providers: ReportProvider[], sources: DashboardSources, labels: Labels, active: ReportId): DashboardTab[] {
  return providers.map((p) => ({
    id: p.id,
    label: labels[p.id] ?? p.label,
    hotkey: p.hotkey,
    status: p.available(sources) ? 'ready' : 'unavailable',
    active: p.id === active,
  }));
}

export function createDashboard(deps: DashboardDeps): DashboardEngine {
  const { sources } = deps;
  const now = deps.now ?? (() => new Date());
  const tz = deps.tzOffsetMinutes ?? new Date().getTimezoneOffset();
  const policy = { ...DEFAULT_POLICY, ...deps.policy };
  const labels = { ...DEFAULT_LABELS, ...deps.labels } as Labels;
  const providers = createRegistry(deps.providers);

  let report: ReportId = providers.some((p) => p.id === deps.initial?.report) ? (deps.initial?.report as ReportId) : 'overview';
  let granularity: Granularity = deps.initial?.granularity ?? 'daily';
  let selection = 0;
  let page = 0;
  let detail: string | null = null;
  const snapshot = createSnapshot({ sources, policy, labels, tzOffsetMinutes: tz, now }, providers);
  const context = (): ReportContext => snapshot.context(granularity, page);
  const providerOf = (id: ReportId) => providers.find((p) => p.id === id) as ReportProvider;
  const reportView = (id: ReportId): ReportView => snapshot.view(providerOf(id), context());

  const view = (): ReportView => (detail !== null && sessionView(context(), detail)) || reportView(report);

  const rowCount = (): number => (detail === null ? (providerOf(report).rows?.(reportView(report)) ?? 0) : 0);

  function goto(id: ReportId): void {
    if (!providers.some((p) => p.id === id)) return;
    report = id;
    selection = 0;
    page = 0;
    detail = null;
  }

  function turnPage(delta: number, at: 'start' | 'end'): void {
    const current = reportView(report);
    if (current.kind !== 'history') return;
    const next = Math.min(Math.max(page + delta, 0), current.totalPages - 1);
    if (next === page) return;
    page = next;
    selection = at === 'start' ? 0 : rowCount() - 1;
  }

  function select(delta: number): void {
    const rows = rowCount();
    if (rows === 0) return;
    const next = selection + delta;
    if (next >= rows) {
      if (report === 'history') turnPage(1, 'start');
    } else if (next < 0) {
      if (report === 'history') turnPage(-1, 'end');
    } else selection = next;
  }

  function refresh(): void {
    snapshot.refresh();
    selection = Math.min(selection, Math.max(0, rowCount() - 1));
  }

  function cycleTab(dir: 1 | -1): void {
    const index = providers.findIndex((p) => p.id === report);
    goto(providers[(index + dir + providers.length) % providers.length].id);
  }

  function openDetail(): void {
    const current = view();
    if (current.kind === 'history') detail = current.rows[selection]?.id ?? null;
  }

  const handlers: { [E in DashboardEvent as E['type']]: (event: E) => void } = {
    tab: (e) => cycleTab(e.dir),
    goto: (e) => goto(e.report),
    granularity: (e) => {
      granularity = e.value ?? GRANULARITIES[(GRANULARITIES.indexOf(granularity) + 1) % GRANULARITIES.length];
    },
    select: (e) => select(e.delta),
    page: (e) => turnPage(e.delta, 'start'),
    open: openDetail,
    refresh,
    back: () => {
      detail = null;
    },
  };
  const dispatch = (event: DashboardEvent) => (handlers[event.type] as (e: DashboardEvent) => void)(event);

  const launchFor = (id: ReportId, index: number): LaunchSpec | null => providerOf(id).launch?.(reportView(id), index) ?? null;

  return {
    tabs: () => tabsOf(providers, sources, labels, report),
    state: () => ({
      report,
      granularity,
      selection,
      asOf: asOfLabel(context()),
      stale: snapshot.ageMs() > policy.staleAfterMinutes * 60_000,
      detail: detail !== null,
    }),
    profile: () => sources.profile.profile(),
    view,
    dispatch,
    activate: () => (detail === null ? launchFor(report, selection) : null),
    summary: () => summarize(context()),
    toJSON(id: ReportId = report) {
      if (!providers.some((p) => p.id === id)) throw new Error(`Unknown report: ${id}`);
      return serialize(context(), id, reportView(id), launchFor(id, 0)?.command);
    },
  };
}
