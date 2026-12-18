import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  acceptedOrders,
  allExamples,
  createBuilderExercise,
  findPattern,
  GRAMMAR_SEED,
  judgeArrangement,
  nextHint,
  shuffle,
} from '../src/grammar/index.js';

const example = (id: string) => {
  const e = allExamples(GRAMMAR_SEED).find((e) => e.id === id);
  assert.ok(e, `Example ${id} not found`);
  return e;
};

/** susunan (id potongan) yang menghasilkan `order` dari potongan soal */
function arrange(ex: ReturnType<typeof createBuilderExercise>, order: string[]): number[] {
  const used = new Set<number>();
  return order.map((text) => {
    const piece = ex.pieces.find((p) => p.text === text && !used.has(p.id));
    assert.ok(piece, `Piece ${text} not found`);
    used.add(piece.id);
    return piece.id;
  });
}

test('createBuilderExercise: semua potongan ada, dan tidak langsung dalam urutan kunci', () => {
  for (const e of allExamples(GRAMMAR_SEED)) {
    for (let run = 0; run < 25; run++) {
      const ex = createBuilderExercise(e);
      assert.deepEqual(ex.pieces.map((p) => p.text).sort(), [...e.tokens].sort());
      const texts = ex.pieces.map((p) => p.text);
      assert.ok(!acceptedOrders(e).some((o) => o.join('|') === texts.join('|')), `${e.id} sudah terurut`);
    }
  }
});

test('createBuilderExercise: rng konstan tetap tidak menghasilkan urutan kunci', () => {
  const e = example('n-wa-n-desu#1');
  const ex = createBuilderExercise(e, () => 0.999);
  assert.notDeepEqual(
    ex.pieces.map((p) => p.text),
    e.tokens,
  );
});

test('shuffle deterministik dengan rng yang sama', () => {
  const seq = () => {
    let i = 0;
    return () => [0.1, 0.7, 0.3, 0.9][i++ % 4];
  };
  assert.deepEqual(shuffle([1, 2, 3, 4, 5], seq()), shuffle([1, 2, 3, 4, 5], seq()));
});

test('judgeArrangement: urutan kanonik dan acceptOrders sama-sama correct', () => {
  const e = example('de-place#1');
  const pattern = findPattern(GRAMMAR_SEED, e.patternId);
  assert.ok(pattern, `Pattern ${e.patternId} not found`);
  const ex = createBuilderExercise(e);
  for (const order of acceptedOrders(e)) {
    const grade = judgeArrangement(ex, arrange(ex, order), { pattern });
    assert.equal(grade.verdict, 'correct', order.join('/'));
  }
  if (e.acceptOrders && e.acceptOrders.length > 0) {
    assert.match(judgeArrangement(ex, arrange(ex, e.acceptOrders[0])).message, /juga diterima/);
  }
});

test('judgeArrangement: dua potongan bersebelahan tertukar -> close/order', () => {
  const e = example('n-wa-n-desu#1'); // わたし/は/がくせい/です
  const ex = createBuilderExercise(e);
  const grade = judgeArrangement(ex, arrange(ex, ['わたし', 'がくせい', 'は', 'です']));
  assert.equal(grade.verdict, 'close');
  assert.equal(grade.mistakeKind, 'order');
  assert.deepEqual(grade.misplaced, [1, 2]);
});

test('judgeArrangement: pola terpenuhi tapi tidak ada di kunci -> close; pola rusak -> wrong', () => {
  const e = example('wo-object#1'); // わたし/は/みず/を/のみます
  const pattern = findPattern(GRAMMAR_SEED, e.patternId);
  assert.ok(pattern, `Pattern ${e.patternId} not found`);
  const ex = createBuilderExercise(e);

  // みず を わたし は のみます : kata kerja di akhir & を...ます terpenuhi, tapi bukan kunci
  const close = judgeArrangement(ex, arrange(ex, ['みず', 'を', 'わたし', 'は', 'のみます']), { pattern });
  assert.equal(close.verdict, 'close');
  assert.match(close.message, /Pola/);

  // kata kerja di depan -> signature を.*ます$ gagal
  const wrong = judgeArrangement(ex, arrange(ex, ['のみます', 'わたし', 'は', 'みず', 'を']), { pattern });
  assert.equal(wrong.verdict, 'wrong');
  assert.equal(wrong.mistakeKind, 'order');
  assert.match(wrong.message, /Rumus/);
});

test('judgeArrangement: susunan belum lengkap -> wrong', () => {
  const e = example('n-wa-n-desu#2');
  const ex = createBuilderExercise(e);
  const grade = judgeArrangement(ex, arrange(ex, ['これ', 'は']));
  assert.equal(grade.verdict, 'wrong');
  assert.match(grade.message, /2 dari 4/);
});

test('judgeArrangement: potongan kembar (teks sama) bisa tertukar tanpa efek', () => {
  const e = { ...example('n-wa-n-desu#1'), tokens: ['あ', 'は', 'あ', 'です'], ja: 'あはあです。', acceptOrders: undefined };
  const ex = createBuilderExercise(e);
  const ids = ex.pieces.filter((p) => p.text === 'あ').map((p) => p.id);
  const hu = ex.pieces.find((p) => p.text === 'は')?.id ?? 0;
  const de = ex.pieces.find((p) => p.text === 'です')?.id ?? 0;
  assert.equal(judgeArrangement(ex, [ids[1], hu, ids[0], de]).verdict, 'correct');
});

test('nextHint: menunjuk potongan berikutnya; menyimpang -> onTrack=false', () => {
  const e = example('n-wa-n-desu#1');
  const ex = createBuilderExercise(e);
  const first = nextHint(ex, []);
  assert.equal(ex.pieces.find((p) => p.id === first.pieceId)?.text, 'わたし');
  const afterTwo = nextHint(ex, arrange(ex, ['わたし', 'は']));
  assert.equal(ex.pieces.find((p) => p.id === afterTwo.pieceId)?.text, 'がくせい');
  assert.deepEqual(nextHint(ex, arrange(ex, ['です'])), { pieceId: null, onTrack: false });
  assert.deepEqual(nextHint(ex, arrange(ex, e.tokens)), { pieceId: null, onTrack: true });
});

test('nextHint: ikut acceptOrders yang sedang ditempuh', () => {
  const e = example('past-mashita#1'); // きのう/わたし/は/... atau わたし/は/きのう/...
  const ex = createBuilderExercise(e);
  const hint = nextHint(ex, arrange(ex, ['わたし']));
  assert.equal(ex.pieces.find((p) => p.id === hint.pieceId)?.text, 'は');
});
