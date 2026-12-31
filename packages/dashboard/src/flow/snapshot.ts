/** Snapshot data: tiap report dibaca saat pertama dibuka, lalu tidak berubah sampai refresh. */
import type { Granularity } from '../model';
import { asOfLabel } from '../reports/shared';
import type { ReportContext, ReportProvider } from '../reports/types';
import type { ReportView } from '../view/types';

type Fixed = Pick<ReportContext, 'sources' | 'policy' | 'labels' | 'tzOffsetMinutes'> & { now: () => Date };

export function createSnapshot({ now, ...fixed }: Fixed, providers: readonly ReportProvider[]) {
  let asOf = now();
  const cache = new Map<string, ReportView>();

  return {
    context: (granularity: Granularity, page: number): ReportContext => ({ ...fixed, asOf, granularity, page }),
    view(provider: ReportProvider, ctx: ReportContext): ReportView {
      const { id } = provider;
      if (!provider.available(fixed.sources)) {
        const title = fixed.labels[id] ?? providers.find((p) => p.id === id)?.label ?? id;
        const reason = `No report is registered for the "${id}" track yet.`;
        return { kind: 'unavailable', report: id, title, reason, asOf: asOfLabel(ctx) };
      }
      const key = `${id}|${ctx.granularity}|${ctx.page}`;
      let view = cache.get(key);
      if (!view) {
        view = provider.build(ctx);
        cache.set(key, view);
      }
      return view;
    },
    refresh(): void {
      cache.clear();
      asOf = now();
    },
    ageMs: (): number => now().getTime() - asOf.getTime(),
  };
}
