import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildQuestions,
  judge,
  judgeChoice,
  type Question,
  QuizError,
  QuizRun,
  quizConfig,
  resultAnswers,
  StatsStore,
  seededRng,
} from '../src/index.js';
import { fixtureCards } from './fixtures.js';

const byPrompt = (qs: Question[], prompt: string): Question => {
  const q = qs.find((x) => x.prompt === prompt);
  assert.ok(q, `soal '${prompt}' tidak ditemukan`);
  return q;
};

test('prompt sama digabung jadi satu soal', () => {
  const qs = buildQuestions(fixtureCards(), quizConfig({ direction: 'meaning-ja', shuffle: false }), undefined, seededRng(1));
  const itu = byPrompt(qs, 'itu');
  assert.ok(['それ', 'あれ'].every((a) => itu.answers.includes(a)));
  assert.equal(qs.filter((q) => q.prompt === 'guru, dosen').length, 1);
  assert.equal(qs.length, 9); // 11 kata - 2 duplikat (guru/dosen, itu)
});

test('id-ja menerima kana, katakana, dan romaji', () => {
  const qs = buildQuestions(fixtureCards(), quizConfig({ direction: 'meaning-ja', shuffle: false }));
  const guru = byPrompt(qs, 'guru, dosen');
  assert.equal(judge(guru, 'せんせい').kind, 'correct');
  assert.equal(judge(guru, 'kyoushi').kind, 'correct');
  assert.equal(judge(guru, 'gakusei').kind, 'wrong');
  assert.equal(judge(byPrompt(qs, 'komputer'), 'konpyuutaa').kind, 'correct');
  const polite = byPrompt(qs, 'orang itu');
  assert.equal(judge(polite, 'anohito').kind, 'correct');
  assert.equal(judge(polite, 'anokata').kind, 'correct');
  assert.equal(judge(guru, 'gakusei').interpreted, 'がくせい');
  assert.equal(judge(guru, 'せんせい').interpreted, '');
});

test('ja-id: bagian jawaban, case-insensitive, typo', () => {
  const qs = buildQuestions(fixtureCards(), quizConfig({ direction: 'ja-meaning', shuffle: false }));
  const q = byPrompt(qs, 'せんせい');
  assert.equal(judge(q, 'Guru').kind, 'correct');
  assert.equal(judge(q, 'dosen').kind, 'correct');
  assert.equal(judge(q, 'guru, dosen').kind, 'correct');
  assert.equal(judge(q, 'dosn').kind, 'close');
  assert.equal(judge(q, 'dosn', { typo: false }).kind, 'wrong');
  assert.equal(judge(q, 'mobil').kind, 'wrong');
  assert.equal(judge(q, '   ').kind, 'wrong');
});

test('pilihan pelajaran, jumlah soal, dan error', () => {
  const cards = fixtureCards();
  const qs = buildQuestions(cards, quizConfig({ lessons: [2], count: 2, shuffle: false }));
  assert.equal(qs.length, 2);
  assert.ok(qs.every((q) => q.cards.every((c) => c.lesson === 2)));
  assert.throws(() => buildQuestions(cards, quizConfig({ lessons: [9] })), QuizError);
  assert.throws(() => buildQuestions(cards, quizConfig({ weak: true }), new StatsStore()), QuizError);
  assert.throws(() => buildQuestions(cards, quizConfig({ weak: true })), QuizError);
});

test('mixed memakai kedua arah', () => {
  const qs = buildQuestions(fixtureCards(), quizConfig({ direction: 'mixed' }), undefined, seededRng(3));
  assert.deepEqual(new Set(qs.map((q) => q.direction)), new Set(['meaning-ja', 'ja-meaning']));
});

test('pilihan ganda memuat jawaban dan pilihan unik', () => {
  const cfg = quizConfig({ mode: 'choice', choices: 4, shuffle: false });
  for (const direction of ['meaning-ja', 'ja-meaning'] as const) {
    for (const q of buildQuestions(fixtureCards(), { ...cfg, direction }, undefined, seededRng(5))) {
      assert.ok(q.choices.length >= 2 && q.choices.length <= 4);
      assert.equal(new Set(q.choices).size, q.choices.length);
      assert.ok(q.choices.includes(q.shown[0]));
      const pos = q.choices.indexOf(q.shown[0]);
      assert.equal(judgeChoice(q, pos).kind, 'correct');
      assert.equal(judgeChoice(q, (pos + 1) % q.choices.length).kind, 'wrong');
    }
  }
  const q = buildQuestions(fixtureCards(), cfg)[0];
  assert.throws(() => judgeChoice(q, 99), QuizError);
});

test('pengecoh diutamakan dari pelajaran yang sama', () => {
  const cfg = quizConfig({ mode: 'choice', choices: 4, lessons: [2], shuffle: false });
  const qs = buildQuestions(fixtureCards(), cfg, undefined, seededRng(7));
  // pelajaran 2 hanya punya 3 soal id-ja (ini, itu(2 kartu), buku) -> pengecoh cukup dari pelajaran 2 + sisanya
  for (const q of qs) assert.ok(q.choices.length >= 3);
});

test('QuizRun: skor, streak, hint, dan statistik', () => {
  const cards = fixtureCards();
  const stats = new StatsStore();
  const qs = buildQuestions(cards, quizConfig({ lessons: [1], shuffle: false }), stats).slice(0, 4);
  let t = 0;
  const run = new QuizRun(qs, quizConfig(), stats, { clock: () => (t += 2) });

  assert.notEqual(run.hint(), null);
  assert.equal(run.submit(run.current.answers[0]).points, 0.75); // 1 hint
  assert.equal(run.submit(run.current.answers[0]).points, 1);
  run.skip();
  run.grade(false);

  assert.ok(run.finished);
  const s = run.summary();
  assert.deepEqual([s.correct, s.wrong, s.skipped, s.close], [2, 1, 1, 0]);
  assert.equal(s.bestStreak, 2);
  assert.equal(s.points, 1.75);
  assert.equal(s.accuracy, 50);
  assert.equal(run.wrongQuestions().length, 2);
  assert.equal(run.results[2].verdict, 'skipped');
  assert.equal(
    stats.totalAnswers,
    qs.reduce((n, q) => n + q.cards.length, 0),
  );
  assert.ok(stats.weakCards(cards).length > 0);
  assert.throws(() => run.current, QuizError);
});

test('hint bisa dimatikan', () => {
  const qs = buildQuestions(fixtureCards(), quizConfig());
  assert.equal(new QuizRun(qs, quizConfig({ hints: false })).hint(), null);
});

test('jawaban hampir benar dihitung 0.5 dan menaikkan streak', () => {
  const qs = buildQuestions(fixtureCards(), quizConfig({ direction: 'ja-meaning', shuffle: false }));
  const run = new QuizRun([byPrompt(qs, 'せんせい')], quizConfig({ direction: 'ja-meaning' }));
  const r = run.submit('dosn');
  assert.equal(r.verdict, 'close');
  assert.equal(r.points, 0.5);
  assert.equal(run.streak, 1);
  assert.equal(run.summary().accuracy, 100);
});

test('resultAnswers: satu baris per kata, poin hanya di baris pertama', () => {
  const qs = buildQuestions(fixtureCards(), quizConfig({ direction: 'meaning-ja', shuffle: false }));
  const guru = byPrompt(qs, 'guru, dosen');
  assert.equal(guru.cards.length, 2);
  const run = new QuizRun([guru], quizConfig());
  const rows = resultAnswers(run.submit('せんせい'));
  assert.equal(rows.length, 2);
  assert.deepEqual(
    rows.map((r) => r.points),
    [1, 0],
  );
  assert.ok(rows.every((r) => r.verdict === 'correct'));
});

test('mode weak hanya memuat kata yang pernah salah', () => {
  const cards = fixtureCards();
  const stats = new StatsStore();
  const [a, b] = cards;
  stats.record(`1|${a.ja.replace(/\s+/g, '')}`, false);
  stats.record(`1|${b.ja.replace(/\s+/g, '')}`, true);
  const qs = buildQuestions(cards, quizConfig({ weak: true }), stats);
  assert.equal(qs.length, 1);
  assert.equal(qs[0].cards[0], a);
});
