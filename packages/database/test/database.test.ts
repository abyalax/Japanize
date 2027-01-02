import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Card, cardKey, type Deck, type QuizSessionSummary } from '@japanize/shared';
import BetterSqlite3 from 'better-sqlite3';
import {
  addCard,
  CardError,
  countCards,
  type DB,
  deleteCard,
  getAllWordStats,
  getCardRecords,
  getCards,
  getLessonNumbers,
  getLessonSummaries,
  getRecentSessions,
  importDeck,
  MAX_SESSIONS,
  openDatabase,
  type QuizSessionRecord,
  recordQuizSession,
  updateCard,
  upsertWordStat,
} from '../src/index.js';
import { migrate } from '../src/schema/index.js';

function card(lesson: number, index: number, ja: string, idn: string): Card {
  return { lesson, index, ja, idn, jaVariants: [ja], idVariants: [idn] };
}

function deckOf(...cards: Card[]): Deck {
  const lessons = new Map<number, Card[]>();
  for (const c of cards) lessons.set(c.lesson, [...(lessons.get(c.lesson) ?? []), c]);
  return { root: null, csvFile: null, lessons, problems: [] };
}

const fresh = (): DB => openDatabase(':memory:');

const SUMMARY: QuizSessionSummary = {
  total: 2,
  correct: 1,
  close: 0,
  wrong: 1,
  skipped: 0,
  points: 1,
  accuracy: 50,
  seconds: 10,
  average: 5,
  bestStreak: 1,
};

function sessionRecord(over: Partial<QuizSessionRecord> = {}): QuizSessionRecord {
  return {
    startedAt: '2026-12-16T01:00:00.000Z',
    finishedAt: '2026-12-16T01:00:10.000Z',
    direction: 'meaning-ja',
    mode: 'type',
    lessons: '1-2',
    summary: SUMMARY,
    answers: [],
    wordStats: [],
    ...over,
  };
}

test('importDeck menyimpan kartu & pelajaran', () => {
  const db = fresh();
  importDeck(db, deckOf(card(1, 1, 'わたし', 'saya'), card(1, 2, 'あなた', 'anda'), card(2, 1, 'これ', 'ini')));
  assert.equal(countCards(db), 3);
  assert.deepEqual(getLessonNumbers(db), [1, 2]);
  assert.deepEqual(getLessonSummaries(db), [
    { number: 1, cardCount: 2, userCount: 0 },
    { number: 2, cardCount: 1, userCount: 0 },
  ]);
  assert.deepEqual(
    getCards(db, [2]).map((c) => c.ja),
    ['これ'],
  );
});

test('importDeck ulang: kata dari file diganti, kata buatan pengguna dipertahankan', () => {
  const db = fresh();
  importDeck(db, deckOf(card(1, 1, 'わたし', 'saya'), card(1, 2, 'あなた', 'anda')));
  addCard(db, card(1, 0, 'ほん', 'buku'));
  addCard(db, card(5, 0, 'いぬ', 'anjing'));

  // file diubah: "あなた" hilang, ada 3 kata baru di pelajaran 1
  importDeck(
    db,
    deckOf(card(1, 1, 'わたし', 'saya'), card(1, 2, 'かれ', 'dia'), card(1, 3, 'かのじょ', 'dia (p)'), card(1, 4, 'これ', 'ini')),
  );

  const records = getCardRecords(db);
  assert.deepEqual(
    records.map((r) => [r.card.lesson, r.card.index, r.card.ja, r.source]),
    [
      [1, 1, 'わたし', 'deck'],
      [1, 2, 'かれ', 'deck'],
      [1, 3, 'かのじょ', 'deck'],
      [1, 4, 'これ', 'deck'],
      [1, 5, 'ほん', 'user'], // nomor urut user menyambung setelah kata dari file
      [5, 1, 'いぬ', 'user'],
    ],
  );
  assert.deepEqual(getLessonNumbers(db), [1, 5]);
});

test('importDeck: pelajaran yang hilang dari file ikut dihapus bila tidak punya kata pengguna', () => {
  const db = fresh();
  importDeck(db, deckOf(card(1, 1, 'わたし', 'saya'), card(2, 1, 'これ', 'ini')));
  importDeck(db, deckOf(card(1, 1, 'わたし', 'saya')));
  assert.deepEqual(getLessonNumbers(db), [1]);
});

test('importDeck: kata file yang kuncinya sama dengan kata pengguna menggantikannya', () => {
  const db = fresh();
  importDeck(db, deckOf(card(1, 1, 'わたし', 'saya')));
  addCard(db, card(1, 0, 'ほん', 'buku'));
  importDeck(db, deckOf(card(1, 1, 'わたし', 'saya'), card(1, 2, 'ほん', 'buku (file)')));
  const records = getCardRecords(db);
  assert.equal(records.length, 2);
  assert.ok(records.every((r) => r.source === 'deck'));
  assert.equal(records[1].card.idn, 'buku (file)');
});

test('addCard: nomor urut otomatis, pelajaran baru dibuat, duplikat ditolak', () => {
  const db = fresh();
  importDeck(db, deckOf(card(1, 1, 'わたし', 'saya')));
  assert.equal(addCard(db, card(1, 0, 'ほん', 'buku')).index, 2);
  assert.equal(addCard(db, card(7, 0, 'いぬ', 'anjing')).index, 1);
  assert.deepEqual(getLessonNumbers(db), [1, 7]);
  assert.throws(() => addCard(db, card(1, 0, 'ほん', 'lain')), CardError);
  // spasi pada teks Jepang diabaikan di kunci kata, sama seperti kunci kartu dari file
  assert.throws(() => addCard(db, card(1, 0, 'ほ ん', 'lain')), CardError);
  assert.equal(countCards(db), 3);
});

test('updateCard: mengubah kata pengguna, statistik ikut pindah kunci', () => {
  const db = fresh();
  importDeck(db, deckOf(card(1, 1, 'わたし', 'saya')));
  const added = addCard(db, card(1, 0, 'ほん', 'buku'));
  upsertWordStat(db, {
    cardKey: cardKey(added),
    seen: 4,
    correct: 1,
    lastSeenAt: null,
    dueAt: null,
    ease: 2.5,
    intervalDays: 0,
    reps: 0,
  });

  const updated = updateCard(db, 1, added.index, card(1, 0, 'ほんや', 'toko buku'));
  assert.deepEqual([updated.ja, updated.index], ['ほんや', 2]);
  assert.deepEqual(
    getAllWordStats(db).map((s) => [s.cardKey, s.seen]),
    [['1|ほんや', 4]],
  );

  // hanya terjemahan berubah: kunci tetap, statistik tetap
  updateCard(db, 1, 2, card(1, 0, 'ほんや', 'toko buku bekas'));
  assert.deepEqual(
    getAllWordStats(db).map((s) => s.cardKey),
    ['1|ほんや'],
  );
  assert.equal(getCards(db).find((c) => c.index === 2)?.idn, 'toko buku bekas');
});

test('updateCard/deleteCard: kata dari file dan kata yang tidak ada ditolak', () => {
  const db = fresh();
  importDeck(db, deckOf(card(1, 1, 'わたし', 'saya')));
  addCard(db, card(1, 0, 'ほん', 'buku'));
  assert.throws(() => updateCard(db, 1, 1, card(1, 0, 'x', 'y')), /file data/);
  assert.throws(() => deleteCard(db, 1, 1), /file data/);
  assert.throws(() => deleteCard(db, 1, 99), CardError);
  assert.throws(() => updateCard(db, 3, 1, card(3, 0, 'x', 'y')), CardError);
  // ubah menjadi kata yang sudah ada -> ditolak
  addCard(db, card(1, 0, 'いぬ', 'anjing'));
  assert.throws(() => updateCard(db, 1, 3, card(1, 0, 'ほん', 'buku')), CardError);
});

test('deleteCard: menghapus kata + statistiknya, pelajaran kosong dibuang', () => {
  const db = fresh();
  const added = addCard(db, card(9, 0, 'ほん', 'buku'));
  upsertWordStat(db, {
    cardKey: cardKey(added),
    seen: 1,
    correct: 0,
    lastSeenAt: null,
    dueAt: null,
    ease: 2.5,
    intervalDays: 0,
    reps: 0,
  });
  assert.deepEqual(getLessonNumbers(db), [9]);
  deleteCard(db, 9, added.index);
  assert.equal(countCards(db), 0);
  assert.deepEqual(getLessonNumbers(db), []);
  assert.equal(getAllWordStats(db).length, 0);
});

test('recordQuizSession: sesi, jawaban, dan statistik tersimpan; getRecentSessions terbaru dulu', () => {
  const db = fresh();
  const a = recordQuizSession(
    db,
    sessionRecord({
      answers: [
        {
          cardKey: '1|わたし',
          verdict: 'correct',
          givenText: 'watashi',
          seconds: 2,
          hintsUsed: 0,
          points: 1,
          answeredAt: '2026-12-16T01:00:02.000Z',
        },
        {
          cardKey: '1|あなた',
          verdict: 'wrong',
          givenText: 'x',
          seconds: 3,
          hintsUsed: 1,
          points: 0,
          answeredAt: '2026-12-16T01:00:05.000Z',
        },
      ],
      wordStats: [
        {
          cardKey: '1|わたし',
          seen: 1,
          correct: 1,
          lastSeenAt: '2026-12-16T01:00:02.000Z',
          dueAt: null,
          ease: 2.5,
          intervalDays: 0,
          reps: 0,
        },
        {
          cardKey: '1|あなた',
          seen: 1,
          correct: 0,
          lastSeenAt: '2026-12-16T01:00:05.000Z',
          dueAt: null,
          ease: 2.5,
          intervalDays: 0,
          reps: 0,
        },
      ],
    }),
  );
  const b = recordQuizSession(db, sessionRecord({ lessons: 'all', mode: 'choice' }));
  assert.ok(b > a);

  const sessions = getRecentSessions(db);
  assert.deepEqual(
    sessions.map((s) => s.id),
    [b, a],
  );
  assert.equal(sessions[0].mode, 'choice');
  assert.equal(sessions[1].lessons, '1-2');
  assert.deepEqual(sessions[1].summary, SUMMARY);
  assert.equal(getRecentSessions(db, 1).length, 1);

  const n = (sql: string) => (db.prepare(sql).get() as { n: number }).n;
  assert.equal(n('SELECT COUNT(*) AS n FROM quiz_answers'), 2);
  assert.equal(getAllWordStats(db).length, 2);
  // upsert menimpa baris lama
  recordQuizSession(
    db,
    sessionRecord({
      wordStats: [
        { cardKey: '1|わたし', seen: 2, correct: 2, lastSeenAt: null, dueAt: null, ease: 2.5, intervalDays: 0, reps: 0 },
      ],
    }),
  );
  assert.equal(getAllWordStats(db).find((s) => s.cardKey === '1|わたし')?.seen, 2);
});

test('recordQuizSession membuang sesi terlama di atas MAX_SESSIONS', () => {
  const db = fresh();
  const answer = {
    cardKey: '1|x',
    verdict: 'correct' as const,
    givenText: '',
    seconds: 1,
    hintsUsed: 0,
    points: 1,
    answeredAt: 't',
  };
  let first = 0;
  for (let i = 0; i < MAX_SESSIONS + 3; i++) {
    const id = recordQuizSession(db, sessionRecord({ answers: [answer] }));
    if (i === 0) first = id;
  }
  const n = (sql: string) => (db.prepare(sql).get() as { n: number }).n;
  assert.equal(n('SELECT COUNT(*) AS n FROM quiz_sessions'), MAX_SESSIONS);
  assert.equal(n(`SELECT COUNT(*) AS n FROM quiz_sessions WHERE id = ${first}`), 0);
  assert.equal(n('SELECT COUNT(*) AS n FROM quiz_answers'), MAX_SESSIONS); // jawaban sesi lama ikut terhapus
});

test('migrasi: database skema v1 ditambah kolom baru tanpa kehilangan data', () => {
  const raw = new BetterSqlite3(':memory:');
  raw.exec(`
    CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE lessons (number INTEGER PRIMARY KEY, card_count INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE cards (
      id INTEGER PRIMARY KEY AUTOINCREMENT, card_key TEXT NOT NULL UNIQUE,
      lesson INTEGER NOT NULL REFERENCES lessons(number) ON DELETE CASCADE, idx INTEGER NOT NULL,
      ja TEXT NOT NULL, idn TEXT NOT NULL, ja_variants TEXT NOT NULL, id_variants TEXT NOT NULL
    );
    CREATE TABLE quiz_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT, started_at TEXT NOT NULL, finished_at TEXT,
      direction TEXT NOT NULL, mode TEXT NOT NULL, summary TEXT
    );
    INSERT INTO lessons VALUES (1, 1);
    INSERT INTO cards (card_key, lesson, idx, ja, idn, ja_variants, id_variants)
      VALUES ('1|わたし', 1, 1, 'わたし', 'saya', '["わたし"]', '["saya"]');
    INSERT INTO quiz_sessions (started_at, direction, mode) VALUES ('t', 'meaning-ja', 'type');
  `);
  migrate(raw);
  migrate(raw); // idempoten
  const db = raw as unknown as DB;
  assert.equal(getCardRecords(db)[0].source, 'deck');
  assert.equal(getRecentSessions(db)[0].lessons, 'all');
  assert.equal(getRecentSessions(db)[0].direction, 'meaning-ja', 'arah lama diganti nama saat migrasi');
  assert.equal((raw.prepare("SELECT value FROM meta WHERE key = 'schema_version'").get() as { value: string }).value, '8');
});

test('kolom arti_en tersimpan, diubah lewat updateCard, dan dibaca ulang', () => {
  const db = openDatabase(':memory:');
  const withEn: Card = { ...card(1, 1, 'わたし', 'saya'), en: 'I, me', enVariants: ['i', 'me'] };
  importDeck(db, deckOf(withEn, card(1, 2, 'あなた', 'anda')));
  const [first, second] = getCards(db, [1]);
  assert.equal(first.en, 'I, me');
  assert.deepEqual([...(first.enVariants ?? [])], ['i', 'me']);
  assert.equal(second.en, undefined, 'kartu tanpa arti_en tidak membawa field en');

  const added = addCard(db, {
    lesson: 1,
    ja: 'やま',
    idn: 'gunung',
    jaVariants: ['やま'],
    idVariants: ['gunung'],
    en: 'mountain',
    enVariants: ['mountain'],
  });
  assert.equal(getCards(db, [1]).find((c) => c.index === added.index)?.en, 'mountain');
  const updated = updateCard(db, 1, added.index, {
    lesson: 1,
    ja: 'やま',
    idn: 'gunung',
    jaVariants: ['やま'],
    idVariants: ['gunung'],
    en: 'hill',
    enVariants: ['hill'],
  });
  assert.equal(updated.en, 'hill');
  assert.equal(getCards(db, [1]).find((c) => c.index === added.index)?.en, 'hill');
});
