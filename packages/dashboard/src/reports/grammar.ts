import type { GrammarView } from '../view/types';
import { asOfLabel, percentOf } from './shared';
import type { ReportContext, ReportProvider } from './types';

function build(ctx: ReportContext): GrammarView {
  const patterns = ctx.sources.grammar?.patterns() ?? [];
  const mistakes = ctx.sources.grammar?.mistakesByKind() ?? [];
  const practiced = patterns.filter((p) => p.seen > 0);
  const seen = practiced.reduce((n, p) => n + p.seen, 0);
  const correct = practiced.reduce((n, p) => n + p.correct, 0);
  return {
    kind: 'grammar',
    practiced: practiced.length,
    totalPatterns: patterns.length,
    accuracy: percentOf(correct, seen),
    mistakesLogged: mistakes.reduce((n, m) => n + m.count, 0),
    patterns: practiced
      .map((p) => ({ id: p.id, title: p.title, seen: p.seen, accuracy: percentOf(p.correct, p.seen) }))
      .sort((a, b) => a.accuracy - b.accuracy || b.seen - a.seen),
    mistakeTypes: [...mistakes].sort((a, b) => b.count - a.count),
    asOf: asOfLabel(ctx),
    empty: practiced.length === 0,
  };
}

export const grammarProvider: ReportProvider = {
  id: 'grammar',
  label: 'Grammar',
  available: (s) => s.grammar !== undefined,
  build,
  rows: (view) => (view.kind === 'grammar' ? view.patterns.length : 0),
  launch: (view, index) => {
    const pattern = view.kind === 'grammar' ? view.patterns[index] : undefined;
    return pattern ? { command: `/build ${pattern.id}` } : null;
  },
};
