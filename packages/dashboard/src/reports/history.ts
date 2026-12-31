import type { HistoryView } from '../view/types';
import { asOfLabel, historyRow } from './shared';
import type { ReportContext, ReportProvider } from './types';

function build(ctx: ReportContext): HistoryView {
  const source = ctx.sources.sessions;
  const pageSize = ctx.policy.historyPageSize;
  const total = source?.count() ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(ctx.page, 0), totalPages - 1);
  return {
    kind: 'history',
    rows: (source?.sessions({ limit: pageSize, offset: page * pageSize }) ?? []).map((s) => historyRow(ctx, s)),
    page,
    pageSize,
    totalPages,
    total,
    asOf: asOfLabel(ctx),
  };
}

export const historyProvider: ReportProvider = {
  id: 'history',
  label: 'History',
  available: (s) => s.sessions !== undefined,
  build,
  rows: (view) => (view.kind === 'history' ? view.rows.length : 0),
};
