import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  allExamples,
  createTranslationExercise,
  findPattern,
  GRAMMAR_SEED,
  type GrammarAttempt,
  judgeTranslation,
  pickExamples,
  summarizeSession,
} from '../src/grammar/index.js';
import { kana } from '../src/index.js';

const example = (id: string) => {
  const e = allExamples(GRAMMAR_SEED).find((e) => e.id === id);
  assert.ok(e, `Example ${id} not found`);
  return e;
};

test('id-ja: kunci utama, variasi jaAnswers, dan abaikan spasi/tanda baca', () => {
  const e = example('ni-direction#1');
  const ex = createTranslationExercise(e, 'id-ja');
  assert.equal(ex.prompt, 'Saya pergi ke sekolah.');
  assert.equal(judgeTranslation(ex, 'わたしは がっこうに いきます。').verdict, 'correct');
  const alt = judgeTranslation(ex, 'がっこうへいきます');
  assert.equal(alt.verdict, 'correct');
  assert.match(alt.message, /Jawaban kunci/);
});

test('id-ja: typo kecil -> close/typo; panjang pendek tanpa toleransi', () => {
  const ex = createTranslationExercise(example('n-wa-n-desu#2'), 'id-ja'); // これはほんです
  const typo = judgeTranslation(ex, 'これはほんでず');
  assert.equal(typo.verdict, 'close');
  assert.equal(typo.mistakeKind, 'typo');
  assert.equal(judgeTranslation(ex, 'これはほんでず', { typo: false }).verdict, 'wrong');
});

test('id-ja: kata benda lain (selisih 2 karakter) bukan typo', () => {
  const e = example('wo-object#2'); // わたしはパンをたべます
  const ex = createTranslationExercise(e, 'id-ja');
  const pattern = findPattern(GRAMMAR_SEED, e.patternId);
  assert.ok(pattern, `Pattern ${e.patternId} not found`);
  const grade = judgeTranslation(ex, 'わたしはみずをたべます', { pattern });
  assert.equal(grade.verdict, 'wrong');
  assert.equal(grade.mistakeKind, 'vocabulary');
});

test('id-ja: salah pola vs pola benar tapi kalimat beda', () => {
  const e = example('wo-object#2'); // わたしはパンをたべます
  const pattern = findPattern(GRAMMAR_SEED, e.patternId);
  assert.ok(pattern, `Pattern ${e.patternId} not found`);
  const ex = createTranslationExercise(e, 'id-ja');

  const noPattern = judgeTranslation(ex, 'わたしはパンがすきです', { pattern });
  assert.equal(noPattern.verdict, 'wrong');
  assert.equal(noPattern.mistakeKind, 'pattern');

  const samePattern = judgeTranslation(ex, 'わたしはみずをのみます', { pattern });
  assert.equal(samePattern.verdict, 'wrong');
  assert.equal(samePattern.mistakeKind, 'vocabulary');
  assert.match(samePattern.message, /sudah dipakai/);
});

test('id-ja: canon kustom (mis. kana.canonJa dari P1.2) dipakai di kedua sisi', () => {
  const ex = createTranslationExercise(example('wo-object#2'), 'id-ja');
  const foldKata = (s: string) => s.replace(/[ァ-ン]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
  assert.equal(judgeTranslation(ex, 'わたしはぱんをたべます').verdict, 'wrong');
  assert.equal(judgeTranslation(ex, 'わたしはぱんをたべます', { canon: foldKata }).verdict, 'correct');
});

test('ja-id: huruf besar/tanda baca diabaikan, variasi idAnswers diterima, typo -> close', () => {
  const ex = createTranslationExercise(example('n-wa-n-desu#1'), 'ja-id');
  assert.equal(ex.prompt, 'わたしはがくせいです。');
  assert.equal(judgeTranslation(ex, '  saya ADALAH mahasiswa!! ').verdict, 'correct');
  assert.equal(judgeTranslation(ex, 'Saya mahasiswa').verdict, 'correct');
  assert.equal(judgeTranslation(ex, 'saya adalah mahasisw').verdict, 'close');
  const wrong = judgeTranslation(ex, 'saya adalah guru');
  assert.equal(wrong.verdict, 'wrong');
  assert.equal(wrong.mistakeKind, 'vocabulary');
});

test('kosong -> skipped', () => {
  const ex = createTranslationExercise(example('n-wa-n-desu#1'), 'id-ja');
  const grade = judgeTranslation(ex, '   ');
  assert.equal(grade.verdict, 'skipped');
  assert.equal(grade.mistakeKind, 'skipped');
  assert.equal(grade.expected, 'わたしはがくせいです。');
});

test('semua contoh seed lulus penilaian dirinya sendiri di kedua arah (+ semua variasi)', () => {
  for (const e of allExamples(GRAMMAR_SEED)) {
    for (const dir of ['id-ja', 'ja-id'] as const) {
      const ex = createTranslationExercise(e, dir);
      for (const a of ex.accepted) assert.equal(judgeTranslation(ex, a).verdict, 'correct', `${e.id} ${dir} ${a}`);
    }
  }
});

test('pickExamples: filter pola, jumlah, tanpa acak, dan 0 = semua', () => {
  const picked = pickExamples(GRAMMAR_SEED, { patternId: 'n-wa-n-desu', shuffle: false });
  assert.deepEqual(
    picked.map((e) => e.id),
    ['n-wa-n-desu#1', 'n-wa-n-desu#2', 'n-wa-n-desu#3'],
  );
  assert.equal(pickExamples(GRAMMAR_SEED, { count: 4 }).length, 4);
  assert.equal(pickExamples(GRAMMAR_SEED, { count: 0 }).length, allExamples(GRAMMAR_SEED).length);
  assert.equal(pickExamples(GRAMMAR_SEED, { patternId: 'tidak-ada' }).length, 0);
});

test('summarizeSession: hitung verdict, akurasi, pola lemah', () => {
  const mk = (patternId: string, verdict: GrammarAttempt['grade']['verdict']): GrammarAttempt => ({
    example: example('n-wa-n-desu#1'),
    patternId,
    exercise: 'builder',
    grade: { verdict, message: '', expected: '', given: '' },
    at: '2026-12-16T00:00:00.000Z',
  });
  const s = summarizeSession([mk('a', 'correct'), mk('b', 'wrong'), mk('b', 'close'), mk('c', 'skipped')]);
  assert.deepEqual(s, { total: 4, correct: 1, close: 1, wrong: 1, skipped: 1, accuracy: 25, weakPatternIds: ['b', 'c'] });
  assert.equal(summarizeSession([]).accuracy, 0);
});

test("id-ja dengan kana.canonJa: katakana dilipat, romaji diterima; 'wa' untuk は memberi tips partikel", () => {
  const ex = createTranslationExercise(example('n-wa-n-desu#1'), 'id-ja'); // わたしはがくせいです
  const canon = (s: string) => kana.canonJa(s, { romaji: true });
  assert.equal(judgeTranslation(ex, 'ワタシハガクセイデス', { canon }).verdict, 'correct');
  assert.equal(judgeTranslation(ex, 'watashi ha gakusei desu', { canon }).verdict, 'correct');
  const wa = judgeTranslation(ex, 'watashi wa gakusei desu', { canon });
  assert.equal(wa.verdict, 'close');
  assert.match(wa.message, /ha, へ = he, を = wo/);
});
