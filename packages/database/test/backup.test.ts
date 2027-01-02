import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { DEFAULT_SETTINGS } from '@japanize/shared';
import {
  backupDatabaseFile,
  exportProgress,
  type ImportSummary,
  importProgress,
  openDatabase,
  recordQuizSession,
  restoreDatabaseFile,
  saveSettings,
  setPatternStat,
  upsertWordStat,
} from '../src/index.js';

function withTmp<T>(fn: (dir: string) => T | Promise<T>): T | Promise<T> {
  const dir = mkdtempSync(join(tmpdir(), 'japanize-backup-test-'));
  const result = fn(dir);
  const cleanup = () => rmSync(dir, { recursive: true, force: true });
  if (result instanceof Promise) {
    return result.finally(cleanup);
  }
  try {
    return result;
  } finally {
    cleanup();
  }
}

test('exportProgress: menulis CSV untuk data flat dan JSON untuk data bersarang', async () => {
  await withTmp(async (dir) => {
    const db = openDatabase(':memory:');
    upsertWordStat(db, {
      cardKey: '1-1',
      seen: 5,
      correct: 4,
      lastSeenAt: '2026-01-01T00:00:00.000Z',
      dueAt: null,
      ease: 2.5,
      intervalDays: 0,
      reps: 0,
    });
    setPatternStat(db, { patternId: 'te-form', seen: 3, correct: 2, lastSeenAt: '2026-01-01T00:00:00.000Z' });
    recordQuizSession(db, {
      startedAt: '2026-01-01T00:00:00.000Z',
      finishedAt: '2026-01-01T00:05:00.000Z',
      direction: 'meaning-ja',
      mode: 'type',
      lessons: 'all',
      summary: {
        total: 1,
        correct: 1,
        close: 0,
        wrong: 0,
        skipped: 0,
        points: 10,
        accuracy: 1,
        seconds: 3,
        average: 3,
        bestStreak: 1,
      },
      answers: [
        {
          cardKey: '1-1',
          verdict: 'correct',
          givenText: 'x',
          seconds: 3,
          hintsUsed: 0,
          points: 10,
          answeredAt: '2026-01-01T00:05:00.000Z',
        },
      ],
      wordStats: [],
    });

    const manifest = await exportProgress(db, dir);

    assert.equal(manifest.counts.wordStats, 1);
    assert.equal(manifest.counts.grammarStats, 1);
    assert.equal(manifest.counts.quizSessions, 1);

    const wordStatsCsv = readFileSync(join(dir, 'word-stats.csv'), 'utf-8');
    assert.match(wordStatsCsv, /^card_key,seen,correct,last_seen_at,due_at,ease,interval_days,reps\n/);
    assert.match(wordStatsCsv, /1-1,5,4,/);

    const sessions = JSON.parse(readFileSync(join(dir, 'quiz-sessions.json'), 'utf-8'));
    assert.equal(sessions.length, 1);
    assert.equal(sessions[0].answers.length, 1);
    assert.equal(sessions[0].answers[0].cardKey, '1-1');

    assert.ok(existsSync(join(dir, 'grammar-stats.csv')));
    assert.ok(existsSync(join(dir, 'grammar-mistakes.json')));
    assert.ok(existsSync(join(dir, 'settings.json')));
    assert.ok(existsSync(join(dir, 'manifest.json')));
  });
});

test('importProgress: round-trip ke database baru, dan re-import tidak menduplikasi sesi', async () => {
  await withTmp(async (dir) => {
    const source = openDatabase(':memory:');
    upsertWordStat(source, {
      cardKey: '2-3',
      seen: 9,
      correct: 7,
      lastSeenAt: null,
      dueAt: '2026-02-01T00:00:00.000Z',
      ease: 2.5,
      intervalDays: 0,
      reps: 0,
    });
    recordQuizSession(source, {
      startedAt: '2026-01-01T00:00:00.000Z',
      finishedAt: '2026-01-01T00:05:00.000Z',
      direction: 'ja-meaning',
      mode: 'choice',
      lessons: '1-2',
      summary: {
        total: 1,
        correct: 0,
        close: 0,
        wrong: 1,
        skipped: 0,
        points: 0,
        accuracy: 0,
        seconds: 2,
        average: 2,
        bestStreak: 0,
      },
      answers: [],
      wordStats: [],
    });
    saveSettings(source, { ...DEFAULT_SETTINGS, dataDir: dir });
    await exportProgress(source, dir);

    const target = openDatabase(':memory:');
    const first: ImportSummary = importProgress(target, dir);
    assert.equal(first.wordStats, 1);
    assert.equal(first.quizSessions, 1);

    const second: ImportSummary = importProgress(target, dir);
    assert.equal(second.quizSessions, 0, 're-import sesi yang sama tidak menduplikasi baris quiz_sessions');

    const sessionCount = (target.prepare('SELECT COUNT(*) AS n FROM quiz_sessions').get() as { n: number }).n;
    assert.equal(sessionCount, 1);
  });
});

test('importProgress: folder tidak ada melempar error yang jelas', () => {
  const db = openDatabase(':memory:');
  assert.throws(() => importProgress(db, '/tidak/ada/folder/ini'), /Folder tidak ditemukan/);
});

test('backupDatabaseFile + restoreDatabaseFile: salin file db dan pulihkan di path lain', () => {
  withTmp((dir) => {
    const dbPath = join(dir, 'live', 'japanize.db');
    const db = openDatabase(dbPath);
    upsertWordStat(db, {
      cardKey: '1-1',
      seen: 1,
      correct: 1,
      lastSeenAt: null,
      dueAt: null,
      ease: 2.5,
      intervalDays: 0,
      reps: 0,
    });
    db.pragma('wal_checkpoint(TRUNCATE)');

    const backupDir = join(dir, 'backups');
    const backupPath = backupDatabaseFile(db, dbPath, backupDir);
    assert.ok(existsSync(backupPath));

    const restoredPath = join(dir, 'restored', 'japanize.db');
    restoreDatabaseFile(backupPath, restoredPath);
    assert.ok(existsSync(restoredPath));

    const restored = openDatabase(restoredPath);
    const stat = restored.prepare('SELECT * FROM word_stats WHERE card_key = ?').get('1-1') as { seen: number } | undefined;
    assert.ok(stat);
    assert.equal(stat?.seen, 1);

    // Close database connections before cleanup to avoid Windows permission errors
    db.close();
    restored.close();
  });
});
