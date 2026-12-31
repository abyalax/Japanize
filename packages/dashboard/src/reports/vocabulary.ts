import type { VocabularyView } from '../view/types';
import { asOfLabel, percentOf } from './shared';
import type { ReportContext, ReportProvider } from './types';

function build(ctx: ReportContext): VocabularyView {
  const source = ctx.sources.decks;
  const decks = source?.decks() ?? [];
  const sum = (key: 'cards' | 'started' | 'mastered') => decks.reduce((n, d) => n + d[key], 0);
  return {
    kind: 'vocabulary',
    totals: {
      cards: sum('cards'),
      started: sum('started'),
      mastered: sum('mastered'),
      due: ctx.sources.review?.dueNow(ctx.asOf),
    },
    decks: decks.map((d) => ({
      id: d.id,
      label: d.label,
      cards: d.cards,
      started: d.started,
      mastered: d.mastered,
      accuracy: percentOf(d.correct, d.answers),
      answers: d.answers,
    })),
    weakest: (source?.weakItems(ctx.policy.weakItemsLimit) ?? []).map((w) => ({
      label: w.label,
      hint: w.hint,
      seen: w.seen,
      accuracy: percentOf(w.correct, w.seen),
    })),
    asOf: asOfLabel(ctx),
    empty: decks.length === 0,
  };
}

export const vocabularyProvider: ReportProvider = {
  id: 'vocabulary',
  label: 'Vocabulary',
  available: (s) => s.decks !== undefined,
  build,
  rows: (view) => (view.kind === 'vocabulary' ? view.decks.length : 0),
  launch: (view, index) => {
    const deck = view.kind === 'vocabulary' ? view.decks[index] : undefined;
    return deck ? { command: `/quiz ${deck.id}` } : null;
  },
};
