// @vitest-environment node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { makeCard } from '@japanize/core';
import { DEFAULT_SETTINGS, type QuizSessionRecord } from '@japanize/shared';
import { describe, expect, it } from 'vitest';
import { DB_VERSION, openDatabase } from '@/data/idb/schema';
import { seedDatabase } from '@/data/idb/seed';
import { MAX_SESSIONS } from '@/data/idb/stats';
import { createRepositoryLoader, openRepositories } from '@/data/repositories';
import { CardError } from '@/data/types';
import { seedFiles } from './seedFiles';

const files = seedFiles();
const seedCardCount = files.vocabulary.trim().split(/\r?\n/).length - 1;
let counter = 0;
const freshName = () => `test-${++counter}`;
const open = (name = freshName(), sources = files) => openRepositories(sources, name);
const word = (ja: string, lesson = 1) => makeCard(lesson, 0, ja, 'contoh');

const session = (at: string, cardKey = '1|わたし'): QuizSessionRecord => ({
  startedAt: at,
  finishedAt: at,
  direction: 'meaning-ja',
  mode: 'choice',
  lessons: '1',
  summary: {
    total: 1,
    correct: 1,
    close: 0,
    wrong: 0,
    skipped: 0,
    points: 1,
    accuracy: 100,
    seconds: 2,
    average: 2,
    bestStreak: 1,
  },
  answers: [{ cardKey, verdict: 'correct', givenText: 'わたし', seconds: 2, hintsUsed: 0, points: 1, answeredAt: at }],
  wordStats: [{ cardKey, seen: 1, correct: 1, lastSeenAt: at, dueAt: null, ease: 2.5, intervalDays: 0, reps: 0 }],
});

describe('skema dan seed', () => {
  it('versi database sama dengan SCHEMA_VERSION SQLite', () => {
    const schema = readFileSync(resolve(__dirname, '../../../packages/database/src/schema/index.ts'), 'utf-8');
    expect(DB_VERSION).toBe(Number(/SCHEMA_VERSION = (\d+)/.exec(schema)?.[1]));
  });

  it('memuat ketiga file data', async () => {
    const repos = await open();
    const lessons = await repos.vocabulary.getLessonSummaries();
    expect(lessons.map((l) => l.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(lessons.reduce((sum, l) => sum + l.cardCount, 0)).toBe(seedCardCount);
    expect(await repos.grammar.getPatterns()).toEqual(
      JSON.parse(files.grammar).map((p: { id: string }) => expect.objectContaining({ id: p.id })),
    );
    expect(await repos.sentences.getPatterns()).toHaveLength(JSON.parse(files.sentences).length);
  });

  it('seed ulang hanya bila isi berubah, dan kata pengguna bertahan', async () => {
    const name = freshName();
    const repos = await open(name);
    await repos.vocabulary.addCard(word('てすと'));
    const db = await openDatabase(name);
    expect(await seedDatabase(db, files)).toBe(false);

    const changed = { ...files, vocabulary: `${files.vocabulary.trimEnd()}\nx1,あたらしい,phrase,,baru,1,\n` };
    expect(await seedDatabase(db, changed)).toBe(true);
    const cards = await repos.vocabulary.getCardRecords([1]);
    expect(cards.map((c) => c.card.index)).toEqual(cards.map((_, i) => i + 1));
    expect(cards.at(-1)).toMatchObject({ source: 'user', card: { ja: 'てすと' } });
    expect(cards.at(-2)?.card.ja).toBe('あたらしい');
  });

  it('file rusak tidak mengubah data lama', async () => {
    const name = freshName();
    const repos = await open(name);
    const db = await openDatabase(name);
    await expect(seedDatabase(db, { ...files, grammar: '{' })).rejects.toThrow();
    expect(await repos.vocabulary.getCards()).toHaveLength(seedCardCount);
  });

  it('loader mencoba lagi setelah gagal', async () => {
    let calls = 0;
    const load = createRepositoryLoader(() => (++calls === 1 ? Promise.reject(new Error('gagal')) : open()));
    await expect(load()).rejects.toThrow('gagal');
    await expect(load()).resolves.toBeTruthy();
    await load();
    expect(calls).toBe(2);
  });
});

describe('repository', () => {
  it('kata: tambah, ubah (statistik ikut), hapus, dan tolak kata dari file', async () => {
    const repos = await open();
    const added = await repos.vocabulary.addCard(word('てすと'));
    expect(added.index).toBe(40);
    await expect(repos.vocabulary.addCard(word('てすと'))).rejects.toThrow(CardError);
    await expect(repos.vocabulary.deleteCard(1, 1)).rejects.toThrow(CardError);

    const [stat] = session('2026-01-01T00:00:00.000Z', '1|てすと').wordStats;
    if (stat) await repos.stats.upsertWordStat(stat);
    await repos.vocabulary.updateCard(1, 40, word('てすと２'));
    expect(await repos.stats.getWordStat('1|てすと')).toBeUndefined();
    expect(await repos.stats.getWordStat('1|てすと２')).toMatchObject({ seen: 1 });

    await repos.vocabulary.deleteCard(1, 40);
    expect(await repos.stats.getAllWordStats()).toEqual([]);
    expect(await repos.vocabulary.getCards([1])).toHaveLength(39);
  });

  it('settings: default lalu tersimpan dengan tipe yang benar', async () => {
    const repos = await open();
    expect(await repos.settings.load()).toEqual({
      ...DEFAULT_SETTINGS,
      mode: 'choice',
      count: 10,
      strict: false,
      timer: false,
      locale: 'en',
    });
    const next = { ...DEFAULT_SETTINGS, count: 15, hints: false, lessons: '3' };
    await repos.settings.save(next);
    expect(await repos.settings.load()).toEqual(next);
  });

  it('stats: simpan sesi, urutan terbaru, filter waktu, dan batas sesi', async () => {
    const repos = await open();
    for (let i = 0; i <= MAX_SESSIONS; i++) {
      await repos.stats.recordQuizSession(session(new Date(Date.UTC(2026, 0, 1, 0, i)).toISOString()));
    }
    expect(await repos.stats.countSessions()).toBe(MAX_SESSIONS);
    const [latest] = await repos.stats.getRecentSessions(1);
    expect(latest?.startedAt).toBe('2026-01-01T03:20:00.000Z');
    expect(await repos.stats.getAnswersSince('2026-01-01T03:19:00.000Z')).toHaveLength(2);
    const all = await repos.stats.getAllSessionsWithAnswers();
    expect(all.every((s) => s.answers.length === 1)).toBe(true);
    expect(await repos.stats.sessionExists(session('2026-01-01T03:20:00.000Z'))).toBe(true);
    await repos.stats.deleteAll();
    expect(await repos.stats.countSessions()).toBe(0);
  });

  it('grammar: percobaan, log kesalahan, dan import tanpa duplikat', async () => {
    const repos = await open();
    const [pattern] = await repos.grammar.getPatterns();
    const example = pattern?.examples[0];
    if (!pattern || !example) throw new Error('seed grammar kosong');
    const attempt = {
      patternId: pattern.id,
      exampleId: example.id,
      exercise: 'builder' as const,
      givenText: 'x',
      expectedText: 'y',
    };
    await repos.grammar.recordAttempt({ ...attempt, verdict: 'correct' });
    await repos.grammar.recordAttempt({ ...attempt, verdict: 'skipped' });
    expect(await repos.grammar.getPatternStats()).toMatchObject([{ seen: 2, correct: 1 }]);
    const mistakes = await repos.grammar.getMistakes();
    expect(mistakes).toMatchObject([{ kind: 'skipped' }]);
    expect(await repos.grammar.importMistakes(mistakes)).toBe(0);
    expect(await repos.grammar.seed(await repos.grammar.getPatterns())).toBe(false);
  });

  it('unit progress: simpan, flag, dan reset tanpa menghapus settings', async () => {
    const repos = await open();
    const progress = { ref: { track: 'lesson', number: 1 }, status: 'passed' as const, attempts: 2, bestAccuracy: 0.9 };
    await repos.settings.save({ ...DEFAULT_SETTINGS, count: 5 });
    await repos.unitProgress.save(progress);
    await repos.unitProgress.setFlag('seen', '1');
    expect(await repos.unitProgress.get(progress.ref)).toEqual(progress);
    await repos.unitProgress.reset();
    expect(await repos.unitProgress.all()).toEqual([]);
    expect(await repos.unitProgress.flag('seen')).toBeUndefined();
    expect((await repos.settings.load()).count).toBe(5);
  });
});
