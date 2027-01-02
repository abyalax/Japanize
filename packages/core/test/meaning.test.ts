import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildQuestions, canonEn, judge, judgeChoice, makeCard, meaningOf, quizConfig, seededRng } from '../src/index.js';
import { filterCards, searchAllCards } from '../src/search/index.js';

// Kartu lewat `makeCard` dengan arti Inggris (kolom `arti_en`), jalur yang sama dengan loader deck.
const CAT = makeCard(1, 1, 'ねこ', 'kucing', 'the cat');
const DOG = makeCard(1, 2, 'いぬ', 'anjing', 'a dog');
const BOOK = makeCard(2, 1, 'ほん', 'buku', 'book');
const PLAIN = makeCard(2, 2, 'でんしゃ', 'kereta'); // belum punya arti Inggris

test('canonEn membuang artikel awal dan tanda baca', () => {
  assert.equal(canonEn('The cat'), canonEn('cat'));
  assert.equal(canonEn('a dog!'), 'dog');
  assert.equal(canonEn('an apple'), 'apple');
  assert.equal(canonEn('the'), 'the', 'kata tunggal yang kebetulan artikel tetap dipakai');
});

test('meaningOf mengikuti locale dan jatuh ke arti Indonesia bila arti Inggris kosong', () => {
  assert.equal(meaningOf(CAT, 'id').text, 'kucing');
  assert.equal(meaningOf(CAT, 'en').text, 'the cat');
  assert.deepEqual([...meaningOf(CAT, 'en').variants], ['the cat']);
  assert.equal(meaningOf(PLAIN, 'en').text, 'kereta', 'fallback ke arti Indonesia');
});

test('ja-meaning dengan locale en: prompt Jepang, jawaban arti Inggris', () => {
  const qs = buildQuestions(
    [CAT, DOG],
    quizConfig({ direction: 'ja-meaning', locale: 'en', shuffle: false }),
    undefined,
    seededRng(1),
  );
  const cat = qs.find((q) => q.prompt === 'ねこ');
  assert.ok(cat, 'soal untuk ねこ ada');
  assert.equal(cat.locale, 'en');
  assert.deepEqual([...cat.shown], ['the cat']);
  assert.equal(judge(cat, 'cat').kind, 'correct');
  assert.equal(judge(cat, 'The Cat').kind, 'correct');
  assert.equal(judge(cat, 'kucing').kind, 'wrong', 'arti Indonesia tidak diterima di locale en');
});

test('meaning-ja dengan locale en: prompt arti Inggris, jawaban Jepang', () => {
  const qs = buildQuestions(
    [CAT, BOOK],
    quizConfig({ direction: 'meaning-ja', locale: 'en', shuffle: false }),
    undefined,
    seededRng(1),
  );
  const q = qs.find((x) => x.prompt === 'the cat');
  assert.ok(q, 'prompt arti Inggris');
  assert.equal(judge(q, 'ねこ').kind, 'correct');
});

test('typo pada jawaban Inggris ditoleransi sebagai close', () => {
  const qs = buildQuestions(
    [BOOK],
    quizConfig({ direction: 'ja-meaning', locale: 'en', shuffle: false }),
    undefined,
    seededRng(1),
  );
  assert.equal(judge(qs[0], 'bok', { typo: true }).kind, 'close');
  assert.equal(judge(qs[0], 'bok', { typo: false }).kind, 'wrong');
});

test('pengecoh pilihan ganda tidak memakai kata yang artinya sama dalam locale aktif', () => {
  const twin = makeCard(3, 1, 'ネコ', 'kucing peliharaan', 'cat');
  const all = [CAT, DOG, BOOK, twin];
  const qs = buildQuestions(
    all,
    quizConfig({ direction: 'ja-meaning', locale: 'en', mode: 'choice', choices: 4, shuffle: false }),
    undefined,
    seededRng(7),
  );
  const q = qs.find((x) => x.prompt === 'ねこ');
  assert.ok(q, 'soal untuk ねこ ada');
  assert.ok(!q.choices.some((c) => c === 'cat'), 'kata yang artinya "cat" tidak boleh jadi pengecoh');
  const correct = q.choices.indexOf('the cat');
  assert.ok(correct >= 0, 'jawaban benar ada di pilihan');
  assert.equal(judgeChoice(q, correct).kind, 'correct');
});

test('pencarian mengindeks arti sesuai locale', () => {
  const deck = [CAT, DOG, BOOK, PLAIN];
  const en = searchAllCards(
    deck.map((card) => ({ card })),
    'dog',
    'en',
    'meaning-ja',
  ).map((r: { card: { ja: string } }) => r.card.ja);
  assert.ok(en.length >= 1, 'pencarian arti Inggris menemukan kata');
  const records = deck.map((card) => ({ card }));
  assert.equal(
    filterCards(records, 'kucing', 'en').length,
    0,
    'locale en tidak mengindeks arti Indonesia kartu yang punya arti Inggris',
  );
  assert.equal(filterCards(records, 'kucing', 'id').length, 1, 'locale id mengindeks arti Indonesia');
  assert.equal(filterCards(records, 'kereta', 'en').length, 1, 'kartu tanpa arti Inggris tetap bisa dicari lewat fallback');
});
