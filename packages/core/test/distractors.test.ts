import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Card } from '@japanize/shared';
import { buildQuestions, quizConfig, seededRng } from '../src/index.js';

const card = (index: number, lesson: number, ja: string, idn: string): Card => ({
  lesson,
  index,
  ja,
  idn,
  jaVariants: [ja],
  idVariants: idn.split(',').map((s) => s.trim()),
});

const WEEKDAYS = [
  card(1, 4, 'げつようび', 'hari senin'),
  card(2, 4, 'かようび', 'hari selasa'),
  card(3, 4, 'すいようび', 'hari rabu'),
  card(4, 4, 'もくようび', 'hari kamis'),
  card(5, 4, 'きんようび', 'hari jumat'),
  card(6, 4, 'どようび', 'hari sabtu'),
  card(7, 4, 'にちようび', 'hari minggu'),
];
const UNRELATED = [card(8, 4, 'いぬ', 'anjing'), card(9, 4, 'ほん', 'buku'), card(10, 4, 'みず', 'air')];

test('pengecoh pilihan ganda diambil dari pola akhiran yang sama (hari kamis -> daftar hari)', () => {
  const cards = [...WEEKDAYS, ...UNRELATED];
  for (const seed of [1, 2, 3, 4, 5]) {
    const qs = buildQuestions(
      cards,
      quizConfig({ direction: 'meaning-ja', mode: 'choice', choices: 4, shuffle: false }),
      undefined,
      seededRng(seed),
    );
    const q = qs.find((x) => x.prompt === 'hari kamis');
    assert.ok(q, 'soal hari kamis ada');
    const distractors = q.choices.filter((c) => c !== 'もくようび');
    assert.equal(q.choices.length, 4);
    assert.ok(
      distractors.every((c) => c.endsWith('ようび')),
      `pengecoh harus hari lain, dapat ${distractors.join(', ')}`,
    );
  }
});

test('pengecoh tidak memuat jawaban yang benar untuk soal lain (arti sama)', () => {
  const cards = [...WEEKDAYS, card(11, 4, 'もくようび', 'hari kamis, kamis')];
  const qs = buildQuestions(cards, quizConfig({ direction: 'meaning-ja', mode: 'choice', choices: 4 }), undefined, seededRng(7));
  for (const q of qs) assert.equal(new Set(q.choices).size, q.choices.length);
});

test('kata tanpa kemiripan tetap jadi pengecoh bila kandidat mirip habis', () => {
  const qs = buildQuestions(
    [card(1, 1, 'いぬ', 'anjing'), card(2, 1, 'ねこ', 'kucing'), card(3, 1, 'とり', 'burung')],
    quizConfig({ direction: 'meaning-ja', mode: 'choice', choices: 3, shuffle: false }),
    undefined,
    seededRng(3),
  );
  assert.ok(qs.every((q) => q.choices.length === 3));
});
