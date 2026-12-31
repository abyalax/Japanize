import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDashboard, type DashboardSources, type SessionRecord } from '../src';

const session = (id: number): SessionRecord => ({
  id: String(id),
  startedAt: '2026-12-17T10:00:00Z',
  deckLabel: 'Lesson 1',
  mode: id % 3 === 0 ? 'choice' : 'type',
  total: 10,
  correct: 9,
  activeSeconds: 60 * id,
});

function sources(sessionCount = 12): DashboardSources {
  const all = Array.from({ length: sessionCount }, (_, i) => session(sessionCount - i));
  return {
    profile: { profile: () => ({ displayName: 'Abya', level: 'N5' }) },
    activity: {
      activity: () => [
        { date: '2026-12-16', track: 'lesson', answers: 4, correct: 3, seconds: 8 },
        { date: '2026-12-17', track: 'grammar', answers: 2, correct: 0, seconds: 0 },
        // di masa depan: diabaikan
        { date: '2027-01-02', track: 'lesson', answers: 99, correct: 99, seconds: 1 },
      ],
    },
    sessions: { sessions: ({ limit, offset }) => all.slice(offset, offset + limit), count: () => all.length },
    decks: {
      decks: () => [{ id: '2', label: 'Lesson 2', cards: 40, started: 5, mastered: 1, answers: 8, correct: 6 }],
      weakItems: () => [],
    },
  };
}

const create = (now = () => new Date('2026-12-17T12:00:00Z'), data = sources()) =>
  createDashboard({ sources: data, now, tzOffsetMinutes: 0 });

test('overview: accuracy dari quiz saja, streak termasuk grammar, masa depan diabaikan', () => {
  const view = create().view();
  assert.equal(view.kind, 'overview');
  if (view.kind !== 'overview') return;
  const value = Object.fromEntries([...view.headline, ...view.insights].map((s) => [s.id, s.value]));
  assert.equal(value.accuracy, '75.0%');
  assert.equal(value.currentStreak, '2 days');
  assert.equal(value.longestSession, '12m');
  assert.equal(value.mostUsedMode, 'Type · 67%');
  // tanpa ReviewSource dan answerSpeed: "-" dengan alasan, bukan nol
  assert.equal(value.cardsDue, '-');
  assert.equal(value.fastRecall, '-');
});

test('tab: urutan, yang tanpa port "unavailable", dan berputar', () => {
  const dashboard = create();
  assert.deepEqual(
    dashboard.tabs().map((t) => `${t.hotkey}:${t.id}:${t.status}`),
    [
      '1:overview:ready',
      '2:kanji:unavailable',
      '3:vocabulary:ready',
      '4:grammar:unavailable',
      '5:review:unavailable',
      '6:history:ready',
    ],
  );
  dashboard.dispatch({ type: 'tab', dir: -1 });
  assert.equal(dashboard.state().report, 'history');
  dashboard.dispatch({ type: 'tab', dir: 1 });
  assert.equal(dashboard.state().report, 'overview');
  dashboard.dispatch({ type: 'goto', report: 'kanji' });
  assert.equal(dashboard.view().kind, 'unavailable');
});

test('activate meluncurkan latihan; history berganti halaman dan membuka detail', () => {
  const dashboard = create();
  dashboard.dispatch({ type: 'goto', report: 'vocabulary' });
  assert.deepEqual(dashboard.activate(), { command: '/quiz 2' });

  dashboard.dispatch({ type: 'goto', report: 'history' });
  for (let i = 0; i < 10; i++) dashboard.dispatch({ type: 'select', delta: 1 });
  const second = dashboard.view();
  assert.equal(second.kind === 'history' && second.page, 1);
  dashboard.dispatch({ type: 'select', delta: -1 });
  assert.equal(dashboard.state().selection, 9);

  dashboard.dispatch({ type: 'open' });
  assert.equal(dashboard.view().kind, 'session');
  dashboard.dispatch({ type: 'back' });
  assert.equal(dashboard.view().kind, 'history');
});

test('snapshot tidak berubah sampai refresh, dan ditandai basi setelah 5 menit', () => {
  let now = new Date('2026-12-17T12:00:00Z');
  const data = sources(1);
  const dashboard = create(() => now, data);
  dashboard.dispatch({ type: 'goto', report: 'history' });
  const total = () => {
    const view = dashboard.view();
    return view.kind === 'history' ? view.total : -1;
  };
  assert.equal(total(), 1);
  data.sessions = sources(3).sessions;
  now = new Date('2026-12-17T12:06:00Z');
  assert.equal(total(), 1);
  assert.equal(dashboard.state().stale, true);
  dashboard.dispatch({ type: 'refresh' });
  assert.equal(total(), 3);
  assert.equal(dashboard.state().stale, false);
});

test('belum ada aktivitas: empty, Enter mengarah ke /learn', () => {
  const data = sources(0);
  data.activity = { activity: () => [] };
  const dashboard = create(undefined, data);
  const view = dashboard.view();
  assert.equal(view.kind === 'overview' && view.empty, true);
  assert.deepEqual(dashboard.activate(), { command: '/learn' });
});
