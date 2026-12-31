import type { GrammarView, HistoryView, ReportView, ReviewView, SessionDetailView, VocabularyView } from '@japanize/dashboard';
import { PALETTE } from '../../../shared/lib/theme.js';
import { accuracyColor, bar, blank, dim, fit, type Line, line, seg, title } from './lines.js';
import { overviewLines } from './overviewLines.js';

export interface LineOptions {
  width: number;
  compact: boolean;
  selection: number;
}

/** Baris yang bisa dipilih: penanda ❯ pada baris terpilih. */
function selectable(index: number, options: LineOptions, ...segments: Parameters<typeof line>): Line {
  const selected = index === options.selection;
  return {
    ...line(seg(selected ? '❯ ' : '  ', { color: PALETTE.accent, bold: true }), ...segments),
    selected,
  };
}

const pct = (accuracy: number, count: number) =>
  count > 0 ? seg(`  ${accuracy.toFixed(0)}%`, { color: accuracyColor(accuracy) }) : seg('  -', { dim: true });

function vocabulary(view: VocabularyView, o: LineOptions): Line[] {
  const { totals } = view;
  const due = totals.due === undefined ? '' : ` · ${totals.due} due`;
  const nameWidth = o.compact ? 14 : 18;
  const barWidth = o.compact ? 8 : 16;
  return [
    line(`${totals.cards} cards · ${totals.started} started · ${totals.mastered} mastered${due}`),
    blank(),
    title('Progress per deck'),
    ...(view.empty ? [dim('  No decks yet.')] : []),
    ...view.decks.map((d, i) =>
      selectable(
        i,
        o,
        fit(d.label, nameWidth),
        seg(bar(d.cards ? d.started / d.cards : 0, barWidth), { color: PALETTE.accent }),
        seg(o.compact ? ` ${d.started}/${d.cards}` : `  ${d.started}/${d.cards} started · ${d.mastered} mastered`, { dim: true }),
        pct(d.accuracy, d.answers),
      ),
    ),
    blank(),
    title('Weakest words'),
    ...(view.weakest.length === 0 ? [dim('  No mistakes yet.')] : [dim(`  ${fit('Word', 14)}${fit('Meaning', 24)}seen  acc.`)]),
    ...view.weakest.map((w) =>
      line(
        '  ',
        seg(fit(w.label, 14), { color: PALETTE.japanese }),
        seg(fit(w.hint ?? '-', 24), { color: PALETTE.indonesian }),
        String(w.seen).padStart(4),
        pct(w.accuracy, w.seen),
      ),
    ),
  ];
}

function grammar(view: GrammarView, o: LineOptions): Line[] {
  const peak = Math.max(1, ...view.mistakeTypes.map((m) => m.count));
  const idWidth = o.compact ? 0 : 18;
  return [
    line(
      `${view.practiced} of ${view.totalPatterns} patterns practiced`,
      view.empty ? '' : ` · ${view.accuracy.toFixed(0)}% accuracy`,
      ` · ${view.mistakesLogged} mistakes logged`,
    ),
    blank(),
    title('Pattern accuracy, weakest first'),
    ...(view.empty ? [dim('  No patterns practiced yet. Try /build.')] : []),
    ...view.patterns.map((p, i) =>
      selectable(
        i,
        o,
        idWidth ? seg(fit(p.id, idWidth), { dim: true }) : '',
        ` ${fit(p.title, 22)} `,
        seg(bar(p.accuracy / 100, 10), { color: accuracyColor(p.accuracy) }),
        pct(p.accuracy, p.seen),
        seg(o.compact ? '' : `  (${p.seen} ${p.seen === 1 ? 'try' : 'tries'})`, { dim: true }),
      ),
    ),
    blank(),
    title('Mistake types'),
    ...(view.mistakeTypes.length === 0 ? [dim('  No mistakes logged.')] : []),
    ...view.mistakeTypes.map((m) =>
      line(
        `  ${fit(m.kind, 12)}`,
        seg('█'.repeat(Math.max(1, Math.round((m.count / peak) * 10))), { color: PALETTE.warn }),
        ` ${m.count}`,
      ),
    ),
  ];
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function review(view: ReviewView): Line[] {
  const peak = Math.max(1, ...view.forecast.map((f) => f.count));
  const late = view.oldestOverdueDays;
  return [
    line(
      `${view.dueNow} due now · ${view.dueWithinWindow} due within ${view.forecast.length} days`,
      late ? ` · oldest card is ${late} ${late === 1 ? 'day' : 'days'} late` : '',
    ),
    blank(),
    title(`Forecast, next ${view.forecast.length} days`),
    ...view.forecast.map((f) => {
      const day = WEEKDAYS[new Date(`${f.date}T00:00:00Z`).getUTCDay()];
      const size = f.count ? '█'.repeat(Math.max(1, Math.round((f.count / peak) * 16))) : '·';
      return line(`  ${day} ${f.date.slice(8)} ${f.isToday ? '*' : ' '} `, seg(size, { color: PALETTE.accent }), ` ${f.count}`);
    }),
    dim('  * today'),
    blank(),
    dim(`Retention rate   ${view.retention.value}${view.retention.status === 'unavailable' ? ' not available yet' : ''}`),
  ];
}

function history(view: HistoryView, o: LineOptions): Line[] {
  if (view.total === 0) return [dim('No sessions yet. Start with /quiz.')];
  const deckWidth = o.compact ? 12 : 18;
  const row = (n: string, date: string, deck: string, mode: string, score: string, acc: string, time: string) =>
    o.compact
      ? `${date.padEnd(13)}${fit(deck, deckWidth)} ${score.padEnd(8)}${acc}`
      : `${n.padStart(4)}  ${date.padEnd(14)}${fit(deck, deckWidth)} ${mode.padEnd(8)}${score.padEnd(8)}${acc.padEnd(6)}${time}`;
  return [
    dim(`  ${row('#', 'Date', 'Deck', 'Mode', 'Score', 'Acc.', 'Time')}`),
    ...view.rows.map((r, i) =>
      selectable(
        i,
        o,
        row(
          String(view.total - view.page * view.pageSize - i),
          r.date,
          r.deckLabel,
          r.mode,
          `${r.correct}/${r.total}`,
          `${r.accuracy.toFixed(0)}%`,
          r.time,
        ),
      ),
    ),
    blank(),
    dim(`page ${view.page + 1}/${view.totalPages}`),
  ];
}

function session(view: SessionDetailView): Line[] {
  const s = view.session;
  return [
    title(`${s.date} · ${s.deckLabel} · ${s.mode}`),
    line(`${s.correct}/${s.total} correct · ${s.accuracy.toFixed(0)}% · ${s.time}`),
    blank(),
    ...view.answers.map((a) =>
      line(
        `  ${fit(a.verdict, 9)}`,
        seg(fit(a.label, 16), { color: PALETTE.japanese }),
        seg(fit(a.hint ?? '', 22), { color: PALETTE.indonesian }),
        seg(`${a.seconds.toFixed(1)}s`, { dim: true }),
      ),
    ),
  ];
}

export function reportLines(view: ReportView, options: LineOptions): Line[] {
  switch (view.kind) {
    case 'overview':
      return overviewLines(view, options.width, options.compact);
    case 'vocabulary':
      return vocabulary(view, options);
    case 'grammar':
      return grammar(view, options);
    case 'review':
      return review(view);
    case 'history':
      return history(view, options);
    case 'session':
      return session(view);
    case 'unavailable':
      return [title(view.title), blank(), line('  Coming soon'), dim(`  ${view.reason}`)];
  }
}
