import type { SessionDetailView } from '../view/types';
import { asOfLabel, historyRow } from './shared';
import type { ReportContext } from './types';

/** Detail satu sesi (Enter di History); null bila sesinya sudah tidak ada. */
export function sessionView(ctx: ReportContext, sessionId: string): SessionDetailView | null {
  const source = ctx.sources.sessions;
  const record = source?.sessions({ limit: source.count(), offset: 0 }).find((s) => s.id === sessionId);
  if (!record) return null;
  return {
    kind: 'session',
    session: historyRow(ctx, record),
    answers: source?.answers?.(record.id) ?? [],
    asOf: asOfLabel(ctx),
  };
}
