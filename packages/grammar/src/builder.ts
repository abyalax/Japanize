/**
 * Sentence builder (P2.2): menyusun potongan kata menjadi kalimat Jepang yang benar.
 * Logika murni (tanpa React/Ink) supaya bisa dites dan dipakai ulang oleh apps/web nanti.
 */
import type { GrammarExample, GrammarPattern } from '@japanize/shared';
import { matchesPattern } from './patterns.js';
import { type Canon, canonSentence } from './text.js';
import { type GrammarGrade, type Rng, shuffle } from './types.js';

export interface BuilderPiece {
  /** indeks potongan di `example.tokens` (urutan kanonik) — stabil walau potongan diacak */
  id: number;
  text: string;
}

export interface BuilderExercise {
  example: GrammarExample;
  /** soal: terjemahan Indonesia yang harus dijepangkan */
  prompt: string;
  /** potongan dalam urutan acak (bukan urutan jawaban) */
  pieces: BuilderPiece[];
}

export interface BuilderGrade extends GrammarGrade {
  /** posisi (0-based) pada susunan pengguna yang berbeda dari urutan kunci terdekat */
  misplaced: number[];
  /** urutan kunci terdekat dengan susunan pengguna */
  closest: string[];
}

/** Semua urutan yang dianggap benar: kanonik + `acceptOrders`. */
export function acceptedOrders(example: GrammarExample): string[][] {
  return [example.tokens, ...(example.acceptOrders ?? [])];
}

const sameOrder = (a: readonly string[], b: readonly string[]): boolean => a.length === b.length && a.every((t, i) => t === b[i]);

export function createBuilderExercise(example: GrammarExample, rng: Rng = Math.random): BuilderExercise {
  const base: BuilderPiece[] = example.tokens.map((text, id) => ({ id, text }));
  const orders = acceptedOrders(example);
  const isKey = (ps: BuilderPiece[]) =>
    orders.some((o) =>
      sameOrder(
        o,
        ps.map((p) => p.text),
      ),
    );

  // jangan sampai soal muncul sudah dalam urutan benar
  let pieces = shuffle(base, rng);
  for (let attempt = 0; attempt < 20 && isKey(pieces); attempt++) pieces = shuffle(base, rng);
  if (isKey(pieces) && pieces.length > 1) pieces = [...pieces.slice(1), pieces[0]];

  return { example, prompt: example.idn, pieces };
}

function textsOf(exercise: BuilderExercise, arrangement: readonly number[]): string[] {
  const byId = new Map(exercise.pieces.map((p) => [p.id, p.text] as const));
  return arrangement.map((id) => byId.get(id) ?? '');
}

const mismatches = (a: readonly string[], b: readonly string[]): number[] => a.flatMap((t, i) => (t === b[i] ? [] : [i]));

function isAdjacentSwap(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  const diff = mismatches(a, b);
  return diff.length === 2 && diff[1] === diff[0] + 1 && a[diff[0]] === b[diff[1]] && a[diff[1]] === b[diff[0]];
}

/**
 * Nilai susunan pengguna (`arrangement` = daftar id potongan sesuai urutan yang dipilih).
 *
 * - correct : sama dengan urutan kanonik atau salah satu `acceptOrders`
 * - close   : dua potongan bersebelahan tertukar, ATAU susunan memenuhi signature pola
 *             (validasi pola) tetapi berbeda dari kunci
 * - wrong   : selain itu
 */
export function judgeArrangement(
  exercise: BuilderExercise,
  arrangement: readonly number[],
  opts: { pattern?: GrammarPattern; canon?: Canon } = {},
): BuilderGrade {
  const { example } = exercise;
  const texts = textsOf(exercise, arrangement);
  const given = texts.join('');
  const orders = acceptedOrders(example);

  // kunci terdekat (selisih posisi paling sedikit) — dasar umpan balik
  const ranked = orders.map((order) => ({ order, diff: mismatches(texts, order) })).sort((a, b) => a.diff.length - b.diff.length);
  const { order: closest, diff: misplaced } = ranked[0];
  const base = { given, expected: example.ja, closest, misplaced };

  if (texts.length !== example.tokens.length) {
    return {
      ...base,
      verdict: 'wrong',
      mistakeKind: 'order',
      message: `Belum semua potongan dipakai (${texts.length} dari ${example.tokens.length}).`,
    };
  }

  const matchIndex = orders.findIndex((o) => sameOrder(o, texts));
  if (matchIndex >= 0) {
    return {
      ...base,
      misplaced: [],
      verdict: 'correct',
      message: matchIndex > 0 ? 'Benar! Urutan lain ini juga diterima.' : 'Benar!',
    };
  }

  if (orders.some((o) => isAdjacentSwap(texts, o))) {
    return {
      ...base,
      verdict: 'close',
      mistakeKind: 'order',
      message: 'Hampir benar: dua potongan yang bersebelahan tertukar.',
    };
  }

  const { pattern, canon = canonSentence } = opts;
  if (pattern && matchesPattern(pattern, given, canon)) {
    return {
      ...base,
      verdict: 'close',
      mistakeKind: 'order',
      message: `Pola ${pattern.title} sudah terpakai, tetapi urutannya berbeda dari kunci jawaban.`,
    };
  }

  return {
    ...base,
    verdict: 'wrong',
    mistakeKind: 'order',
    message: pattern
      ? `Urutan belum tepat. Rumus: ${pattern.formula}`
      : 'Urutan belum tepat. Kata kerja/predikat di akhir, partikel mengikuti kata bendanya.',
  };
}

/**
 * Petunjuk potongan berikutnya. `onTrack=false` berarti susunan saat ini sudah menyimpang dari
 * semua urutan kunci (pengguna sebaiknya undo/clear dulu).
 */
export function nextHint(
  exercise: BuilderExercise,
  arrangement: readonly number[],
): { pieceId: number | null; onTrack: boolean } {
  const texts = textsOf(exercise, arrangement);
  const order = acceptedOrders(exercise.example).find((o) => sameOrder(o.slice(0, texts.length), texts));
  if (!order) return { pieceId: null, onTrack: false };
  if (texts.length >= order.length) return { pieceId: null, onTrack: true };
  const want = order[texts.length];
  const piece = exercise.pieces.find((p) => p.text === want && !arrangement.includes(p.id));
  return { pieceId: piece?.id ?? null, onTrack: true };
}
