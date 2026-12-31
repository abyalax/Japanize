/**
 * Dashboard statistik bertab (P7.6.1). Semua angka berasal dari view-model @japanize/dashboard;
 * layar ini hanya menerjemahkan tombol menjadi event dan view menjadi baris terminal.
 */
import type { DashboardEngine, DashboardEvent, Granularity } from '@japanize/dashboard';
import { Box, type Key, Text, useInput } from 'ink';
import type React from 'react';
import { useEffect, useReducer, useRef } from 'react';
import { PALETTE } from '../../../shared/lib/theme.js';
import { blank, dim, fit, type Line, line, seg } from '../lib/lines.js';
import { reportLines } from '../lib/reportLines.js';

export interface StatsProps {
  dashboard: DashboardEngine;
  width: number;
  height: number;
  /** false saat command palette / sidebar memegang keyboard */
  active: boolean;
  onHome: () => void;
  onCommand: (command: string) => void;
  onPeriod: (period: Granularity) => void;
}

/** Di bawah lebar ini heatmap diganti sparkline dan kartu dua kolom jadi satu kolom (§5.2). */
const COMPACT_BELOW = 76;
const SHORT_LABELS: Record<string, string> = {
  overview: 'Home',
  vocabulary: 'Vocab',
  grammar: 'Gram',
  review: 'Rev',
  history: 'Hist',
};
const HINTS: Record<string, string> = {
  overview: 'g period · ↑↓ scroll',
  vocabulary: '↑↓ deck · Enter quiz deck · w weak words',
  grammar: '↑↓ pattern · Enter build pattern',
  review: 'Enter start review',
  history: '↑↓ select · PgUp/PgDn page · Enter session detail',
  session: '↑↓ scroll · esc back to history',
};

function tabLines(dashboard: DashboardEngine, compact: boolean): Line[] {
  const gap = compact ? ' ' : '   ';
  const labels = dashboard.tabs().map((tab) => ({
    ...tab,
    text: `${tab.hotkey ?? ''} ${compact ? (SHORT_LABELS[tab.id] ?? tab.label) : tab.label}`,
  }));
  const activeAt = labels.findIndex((t) => t.active);
  const offset = labels.slice(0, activeAt).reduce((n, t) => n + t.text.length + gap.length, 0);
  return [
    line(
      ...labels.map((t, i) =>
        seg(`${t.text}${i < labels.length - 1 ? gap : ''}`, t.active ? { color: PALETTE.accent, bold: true } : { dim: true }),
      ),
    ),
    line(seg(`${' '.repeat(offset)}${'─'.repeat(labels[activeAt]?.text.length ?? 0)}`, { color: PALETTE.accent })),
  ];
}

function eventFor(input: string, key: Key, dashboard: DashboardEngine): DashboardEvent | null {
  if (key.tab) return { type: 'tab', dir: key.shift ? -1 : 1 };
  if (key.leftArrow || key.rightArrow) return { type: 'tab', dir: key.leftArrow ? -1 : 1 };
  if (key.pageUp || key.pageDown) return { type: 'page', delta: key.pageUp ? -1 : 1 };
  if (input === 'g') return { type: 'granularity' };
  if (input === 'r' || input === 'R') return { type: 'refresh' };
  const tab = dashboard.tabs().find((t) => t.hotkey === input);
  return tab ? { type: 'goto', report: tab.id } : null;
}

export function Stats({ dashboard, width, height, active, onHome, onCommand, onPeriod }: StatsProps): React.JSX.Element {
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const scroll = useRef(0);
  const maxScroll = useRef(0);

  // label "as of" jadi tebal setelah snapshot basi, walau tidak ada tombol ditekan
  useEffect(() => {
    const timer = setInterval(redraw, 60_000);
    return () => clearInterval(timer);
  }, []);

  const view = dashboard.view();
  const state = dashboard.state();
  const compact = width < COMPACT_BELOW;
  const inner = Math.max(20, width - 2);

  useInput(
    (input, key) => {
      if (key.ctrl || key.meta) return;
      if (key.escape) {
        if (!dashboard.state().detail) return onHome();
        dashboard.dispatch({ type: 'back' });
        scroll.current = 0;
        return redraw();
      }
      if (input === 'z') return onHome();
      if (input === 'w' && view.kind === 'vocabulary') return onCommand('/weak');
      if (key.return) {
        if (view.kind === 'history') {
          dashboard.dispatch({ type: 'open' });
          scroll.current = 0;
          return redraw();
        }
        const launch = dashboard.activate();
        if (launch) onCommand(launch.command);
        return;
      }
      if (key.upArrow || key.downArrow) {
        const delta = key.upArrow ? -1 : 1;
        const selectable = view.kind === 'vocabulary' || view.kind === 'grammar' || view.kind === 'history';
        if (selectable) dashboard.dispatch({ type: 'select', delta });
        else scroll.current = Math.min(Math.max(scroll.current + delta, 0), maxScroll.current);
        return redraw();
      }
      const event = eventFor(input, key, dashboard);
      if (!event) return;
      dashboard.dispatch(event);
      if (event.type !== 'refresh') scroll.current = 0;
      if (event.type === 'granularity') onPeriod(dashboard.state().granularity);
      redraw();
    },
    { isActive: active },
  );

  const profile = dashboard.profile();
  const heading = ['Stats', profile.level && `JLPT ${profile.level}`, profile.handle && `@${profile.handle}`]
    .filter(Boolean)
    .join(' · ');
  const header: Line[] = [
    line(seg(heading, { bold: true, color: PALETTE.accent })),
    ...tabLines(dashboard, compact),
    line(seg(view.kind === 'overview' ? `g ${state.granularity}` : ' ', { dim: true })),
  ];
  const footer: Line[] = [
    state.stale ? line(seg(`as of ${state.asOf} · press R to refresh`, { bold: true })) : blank(),
    dim(HINTS[view.kind] ?? ''),
    dim(
      compact
        ? 'esc back · tab report · z home · ? help · R refresh'
        : 'esc back · tab/1-6 report · z dashboard · ? help · R refresh',
    ),
  ];

  const body = reportLines(view, { width: inner, compact, selection: state.selection });
  const room = Math.max(3, height - header.length - footer.length);
  maxScroll.current = Math.max(0, body.length - room);
  const selected = body.findIndex((l) => l.selected);
  if (selected >= 0) {
    // sertakan judul di atas baris pertama, dan isi di bawah baris terakhir
    if (state.selection === 0) scroll.current = 0;
    else if (selected < scroll.current) scroll.current = selected;
    else if (selected >= scroll.current + room) scroll.current = selected - room + 1;
  }
  scroll.current = Math.min(scroll.current, maxScroll.current);

  const rows = [...header, ...body.slice(scroll.current, scroll.current + room), ...footer];
  return (
    <Box flexDirection="column" paddingX={1}>
      {rows.map((row, index) => (
        // baris bersifat posisional, tidak punya identitas sendiri
        // biome-ignore lint/suspicious/noArrayIndexKey: posisi baris adalah identitasnya
        <Text key={index} wrap="truncate-end">
          {row.segments.map((s, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: segmen statis dalam satu baris
            <Text key={i} color={s.color} bold={s.bold} dimColor={s.dim}>
              {s.text || (row.segments.length === 1 ? fit('', 1) : '')}
            </Text>
          ))}
        </Text>
      ))}
    </Box>
  );
}
