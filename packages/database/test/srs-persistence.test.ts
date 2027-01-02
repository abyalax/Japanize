import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { QuizAnswer, QuizSessionSummary } from '@japanize/shared';
import BetterSqlite3 from 'better-sqlite3';
import { getAllWordStats, getAnswersSince, openDatabase, recordQuizSession, upsertWordStat } from '../src/index.js';
import { migrate } from '../src/schema/index.js';

const summary: QuizSessionSummary = {
  total: 1,
  correct: 1,
  close: 0,
  wrong: 0,
  skipped: 0,
  points: 1,
  accuracy: 100,
  seconds: 1,
  average: 1,
  bestStreak: 1,
};

test('word_stats menyimpan dan membaca state SRS (ease, interval, reps)', () => {
  const db = openDatabase(':memory:');
  upsertWordStat(db, {
    cardKey: '1|わたし',
    seen: 3,
    correct: 3,
    lastSeenAt: '2026-01-01T00:00:00.000Z',
    dueAt: '2026-01-07T00:00:00.000Z',
    ease: 2.36,
    intervalDays: 6,
    reps: 2,
  });
  const [row] = getAllWordStats(db);
  assert.deepEqual(
    { ease: row.ease, intervalDays: row.intervalDays, reps: row.reps, dueAt: row.dueAt },
    { ease: 2.36, intervalDays: 6, reps: 2, dueAt: '2026-01-07T00:00:00.000Z' },
  );
  db.close();
});

test('migrasi dari skema v2: baris lama mendapat nilai awal SRS', () => {
  const raw = new BetterSqlite3(':memory:');
  raw.exec(`CREATE TABLE word_stats (
    card_key TEXT PRIMARY KEY, seen INTEGER NOT NULL DEFAULT 0, correct INTEGER NOT NULL DEFAULT 0,
    last_seen_at TEXT, due_at TEXT);
    INSERT INTO word_stats (card_key, seen, correct) VALUES ('1|あなた', 4, 2);`);
  migrate(raw);
  const cols = (raw.prepare('PRAGMA table_info(word_stats)').all() as { name: string }[]).map((c) => c.name);
  assert.ok(cols.includes('ease') && cols.includes('interval_days') && cols.includes('reps'));
  const row = raw.prepare('SELECT ease, interval_days, reps FROM word_stats').get() as {
    ease: number;
    interval_days: number;
    reps: number;
  };
  assert.deepEqual(row, { ease: 2.5, interval_days: 0, reps: 0 });
  raw.close();
});

test('getAnswersSince: hanya jawaban sejak waktu yang diminta', () => {
  const db = openDatabase(':memory:');
  const answer = (cardKey: string, answeredAt: string): QuizAnswer => ({
    cardKey,
    verdict: 'correct',
    givenText: '',
    seconds: 1,
    hintsUsed: 0,
    points: 1,
    answeredAt,
  });
  recordQuizSession(db, {
    startedAt: '2026-12-01T00:00:00.000Z',
    finishedAt: '2026-12-18T00:00:00.000Z',
    direction: 'meaning-ja',
    mode: 'type',
    lessons: 'all',
    summary,
    answers: [answer('1|a', '2026-11-01T00:00:00.000Z'), answer('1|b', '2026-12-17T00:00:00.000Z')],
    wordStats: [],
  });
  const recent = getAnswersSince(db, '2026-12-10T00:00:00.000Z');
  assert.deepEqual(
    recent.map((r) => r.cardKey),
    ['1|b'],
  );
  db.close();
});
