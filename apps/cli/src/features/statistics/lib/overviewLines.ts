import type { OverviewView } from '@japanize/dashboard';
import { PALETTE } from '../../../shared/lib/theme.js';
import { blank, center, dim, fit, type Line, line, seg, sparkline, title } from './lines.js';

const HEAT = ['□', '▫', '▪', '■'];
const INSIGHT_WIDTH = 36;

function activityLines(view: OverviewView): Line[] {
  const { activity } = view;
  if (view.empty) {
    return [dim('No study activity yet.'), dim('Start with /learn or /quiz 1, your activity appears here.')];
  }
  if (activity.granularity === 'daily') {
    return [
      dim('Last 12 months'),
      blank(),
      line(`    ${activity.cols.map((c) => fit(c, 5)).join('')}`),
      ...activity.rows.map((day, i) =>
        line(seg(`${day}  `, { dim: true }), seg(activity.levels[i].map((l) => fit(HEAT[l], 5)).join(''), { color: PALETTE.ok })),
      ),
      blank(),
      dim(`Less ${HEAT.join(' ')} More`),
    ];
  }
  const sparks = sparkline(activity.values);
  if (activity.granularity === 'weekly') {
    return [
      dim('Last 12 weeks, answers per week'),
      line(seg(sparks.join(' '), { color: PALETTE.ok })),
      dim(`${fit(activity.labels[0], 20)}${activity.labels[activity.labels.length - 1]}`),
    ];
  }
  return [
    dim('Last 12 months, answers per month'),
    line(activity.labels.map((l) => fit(l, 5)).join('')),
    line(seg(sparks.map((s) => fit(` ${s}`, 5)).join(''), { color: PALETTE.ok })),
  ];
}

function fullOverview(view: OverviewView, width: number): Line[] {
  const { profile, headline, insights, topDecks } = view;
  // lebar kolom mengikuti labelnya supaya label panjang tidak menempel ke tetangganya
  const widths = headline.map((s) => Math.max(s.label.length, s.value.length) + 2);
  const span = Math.min(
    width,
    Math.max(
      60,
      widths.reduce((n, w) => n + w, 0),
    ),
  );
  const column = (text: string, i: number) => fit(center(text, widths[i]), widths[i]);
  const deckWidth = Math.max(12, span - INSIGHT_WIDTH - 17);
  const decks = ['Most practiced decks', ...topDecks.map((d) => `${d.rank}. ${fit(d.label, deckWidth)} (${d.cards} cards)`)];
  const left = ['Quiz insights', ...insights.map((s) => `${fit(s.label, 22)}${s.value.padStart(12)}`)];
  return [
    ...(profile.name ? [line(seg(center(profile.name, span), { bold: true }))] : []),
    ...(profile.handle ? [dim(center(`@${profile.handle}`, span))] : []),
    dim(center(profile.subtitle, span)),
    blank(),
    line(seg(headline.map((s, i) => column(s.value, i)).join(''), { bold: true, color: PALETTE.accent })),
    dim(headline.map((s, i) => column(s.label, i)).join('')),
    blank(),
    title('Study activity'),
    ...activityLines(view),
    blank(),
    ...left.map((text, i) =>
      i === 0
        ? line(seg(fit(text, INSIGHT_WIDTH), { bold: true }), seg(decks[0], { bold: true }))
        : line(`${fit(text, INSIGHT_WIDTH)}${decks[i] ?? ''}`),
    ),
  ];
}

function compactOverview(view: OverviewView, width: number): Line[] {
  const { profile, headline, insights, topDecks, trend } = view;
  const value = Object.fromEntries([...headline, ...insights].map((s) => [s.id, s.value]));
  return [
    line(seg([profile.name, profile.subtitle].filter(Boolean).join(' · '), { bold: true })),
    line(`${fit(`Cards ${value.totalCards}`, 19)}Accuracy ${value.accuracy}`),
    line(`${fit(`Longest ${value.longestSession}`, 19)}Streak ${parseInt(value.currentStreak, 10)} / ${value.longestStreak}`),
    blank(),
    ...(view.empty ? activityLines(view) : [line('Last 12 weeks   ', seg(sparkline(trend).join(''), { color: PALETTE.ok }))]),
    line(`Due for review ${value.cardsDue} · Sessions ${value.totalSessions}`),
    line(`Fast recall ${value.fastRecall} · Mode ${value.mostUsedMode}`),
    ...(value.listeningHeard ? [line(`Listening ${value.listeningHeard} tracks heard`)] : []),
    blank(),
    title('Top decks'),
    ...topDecks.map((d) => line(fit(`${d.rank}. ${d.label} (${d.cards})`, width))),
  ];
}

export function overviewLines(view: OverviewView, width: number, compact: boolean): Line[] {
  return [...(compact ? compactOverview(view, width) : fullOverview(view, width)), blank(), dim(`Statistics as of ${view.asOf}`)];
}
