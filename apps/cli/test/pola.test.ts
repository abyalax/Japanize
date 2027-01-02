/**
 * Tes latihan pola kalimat (/kalimat): pemuatan data, argumen, pembuatan soal deterministik,
 * penilaian jawaban (kana/katakana/romaji), galat data, dan jalur runner statis.
 */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { seededRng } from '@japanize/core';
import type { GeneratedSentence } from '@japanize/sentences';
import {
  buildPolaSession,
  judgePola,
  loadPolaBank,
  PolaError,
  type PolaExercise,
  parsePolaArgs,
} from '../src/shared/lib/pola.js';
import { StaticRuntime } from '../src/static/runtime/runtime';

// Keep these behavior tests pinned to the small lesson fixture. The root data directory is
// the user's bundled vocabulary and can grow independently of the fixture's expected counts.
const DATA = resolve(dirname(fileURLToPath(import.meta.url)), '../../../data/sample');

test('loadPolaBank: memuat kosakata.csv dan lesson.json dari folder data bawaan', () => {
  const bank = loadPolaBank(DATA);
  assert.equal(bank.kosakata.length, 40);
  assert.equal(bank.pola.length, 6);
  assert.equal(bank.pola[0].topic, 'pernyataan_positif');
});

test('kunci jawaban hanya menerima kalimat dengan arti yang sama, bukan kata lain di kategori yang sama', () => {
  const bank = loadPolaBank(DATA);
  for (const polaId of [1, 2]) {
    const session = buildPolaSession(bank, { polaId, count: 30, rng: seededRng(7) });
    const ex = session.exercises.find((e) => e.sentence.slotFillers?.subjek?.arti === 'saya');
    assert.ok(ex, `pola ${polaId} perlu contoh subjek saya`);
    // 'saya' = わたし; 'kamu/anda' = あなた. Mengganti subjek tidak boleh dinilai benar.
    const swapped = ex.sentence.sentence.replace('わたし', 'あなた');
    assert.notEqual(swapped, ex.sentence.sentence);
    assert.equal(judgePola(ex, swapped).verdict, 'wrong', `pola ${polaId}: ${swapped} seharusnya salah`);
    assert.ok(!ex.accepted.includes(swapped));
  }
});

test('pola 3 dan 6 (tanya): subjek tidak pernah saya karena exclude_subcategory first_person', () => {
  const bank = loadPolaBank(DATA);
  for (const polaId of [3, 6]) {
    const session = buildPolaSession(bank, { polaId, count: 120, rng: seededRng(11) });
    for (const ex of session.exercises) {
      assert.notEqual(ex.sentence.slotFillers?.subjek?.arti, 'saya', `pola ${polaId}: ${ex.sentence.sentence}`);
    }
  }
});

test('label soal menyebut nomor dan nama pola', () => {
  const session = buildPolaSession(loadPolaBank(DATA), { polaId: 3, count: 3, rng: seededRng(5) });
  for (const ex of session.exercises) assert.equal(ex.label, 'pola 3 · tanya identitas');
});

test('loadPolaBank: galat jelas bila folder data kosong atau tidak diset', () => {
  assert.throws(() => loadPolaBank(null), PolaError);
  const empty = mkdtempSync(join(tmpdir(), 'pola-empty-'));
  try {
    assert.throws(() => loadPolaBank(empty), /Tidak menemukan kosakata\.csv/);
    writeFileSync(join(empty, 'kosakata.csv'), 'id,word,category,arti,lesson\n');
    assert.throws(() => loadPolaBank(empty), /Tidak menemukan lesson\.json/);
    writeFileSync(join(empty, 'lesson.json'), '{"bukan": "array"}');
    assert.throws(() => loadPolaBank(empty), PolaError);
  } finally {
    rmSync(empty, { recursive: true, force: true });
  }
});

test('parsePolaArgs: satu angka = id pola, dua angka = id lalu jumlah', () => {
  assert.deepEqual(parsePolaArgs([]), {});
  assert.deepEqual(parsePolaArgs(['5']), { polaId: 5 });
  assert.deepEqual(parsePolaArgs(['2', '3']), { polaId: 2, count: 3 });
  assert.throws(() => parsePolaArgs(['x']), PolaError);
  assert.throws(() => parsePolaArgs(['1', '2', '3']), PolaError);
});

test('buildPolaSession: deterministik dengan seed sama, jumlah sesuai, kalimat kunci selalu termasuk jawaban sah', () => {
  const bank = loadPolaBank(DATA);
  const a = buildPolaSession(bank, { count: 6, rng: seededRng(7) });
  const b = buildPolaSession(bank, { count: 6, rng: seededRng(7) });
  assert.equal(a.exercises.length, 6);
  assert.deepEqual(
    a.exercises.map((e) => e.sentence.sentence),
    b.exercises.map((e) => e.sentence.sentence),
  );
  for (const ex of a.exercises) {
    assert.ok(ex.accepted.includes(ex.sentence.sentence), 'kalimat kunci harus termasuk jawaban yang diterima');
    assert.match(ex.prompt, /=/, 'prompt berisi arti per slot');
  }
});

test('buildPolaSession: varian yang kategorinya belum ada (pola 6 "pernyataan") dilaporkan, bukan membuat galat', () => {
  const bank = loadPolaBank(DATA);
  const session = buildPolaSession(bank, { polaId: 6, count: 4, rng: seededRng(1) });
  assert.ok(
    session.skipped.some((s) => s.includes('pola 6 varian pernyataan')),
    session.skipped.join(' | '),
  );
  assert.ok(session.exercises.every((e) => e.sentence.variantName !== 'pernyataan'));
});

test('buildPolaSession: id pola yang tidak ada menghasilkan PolaError', () => {
  assert.throws(() => buildPolaSession(loadPolaBank(DATA), { polaId: 99 }), /Pola 99 tidak ditemukan/);
});

/** Soal buatan tangan untuk menguji penilaian tanpa bergantung pada pembangkit acak. */
function handExercise(sentence: string, accepted: string[] = [sentence]): PolaExercise {
  const generated = { polaId: 1, topic: 'uji', variantName: 'base', sentence, tokens: [], slotFillers: {} };
  return { sentence: generated as unknown as GeneratedSentence, accepted, prompt: 'uji', label: 'pola 1 · uji' };
}

test('judgePola: hiragana, katakana, dan romaji diterima sebagai jawaban yang sama', () => {
  const ex = handExercise('わたしはせんせいです');
  assert.equal(judgePola(ex, 'わたしはせんせいです').verdict, 'correct');
  assert.equal(judgePola(ex, 'ワタシハセンセイデス').verdict, 'correct');
  assert.equal(judgePola(ex, ' わたし は せんせい です ').verdict, 'correct', 'spasi di sekitar tidak ikut dinilai');
  // Konvensi romaji aplikasi: partikel は ditulis `ha` (sama dengan tips di layar /translate).
  assert.equal(judgePola(ex, 'watashi ha sensei desu').verdict, 'correct');
  assert.equal(judgePola(ex, 'watashi wa sensei desu').verdict, 'wrong');
});

test('judgePola: tanda baca Jepang (。、) dan Latin (.,) diabaikan', () => {
  const ex = handExercise('わたしはせんせいです');
  assert.equal(judgePola(ex, 'わたしはせんせいです。').verdict, 'correct', 'titik Jepang diabaikan');
  assert.equal(judgePola(ex, 'わたしはせんせいです.').verdict, 'correct', 'titik Latin diabaikan');
  assert.equal(judgePola(ex, 'わたしは、せんせいです').verdict, 'correct', 'koma Jepang diabaikan');
  assert.equal(judgePola(ex, 'わたしは,せんせいです').verdict, 'correct', 'koma Latin diabaikan');
});

test('judgePola: jawaban yang benar-benar salah ditandai wrong dan menampilkan kalimat kunci', () => {
  const ex = handExercise('わたしはせんせいです', ['わたしはせんせいです', 'あなたはせんせいです']);
  assert.equal(judgePola(ex, 'あなたはせんせいです').verdict, 'correct', 'kalimat lain yang sah juga diterima');
  const wrong = judgePola(ex, 'わたしはがくせいです');
  assert.equal(wrong.verdict, 'wrong');
  assert.equal(wrong.expected, 'わたしはせんせいです');
  assert.match(wrong.message, /Kalimat kunci: わたしはせんせいです/);
});

test('StaticRuntime: /kalimat berjalan di runner statis dan menghasilkan pratinjau soal', async () => {
  const runtime = new StaticRuntime({ fresh: true });
  try {
    const result = await runtime.run({ argv: ['kalimat', '1', '2'], answers: [], seed: 11 });
    assert.equal(result.ok, true);
    assert.equal(result.screen, 'pola');
    const view = result.view as { kind: string; exercises: { answer: string; accepted: string[] }[] };
    assert.equal(view.kind, 'pola');
    assert.equal(view.exercises.length, 2);
    for (const ex of view.exercises) assert.ok(ex.accepted.includes(ex.answer));
  } finally {
    runtime.close();
  }
});

test('judgePola: karakter tak terlihat dari IME/salin-tempel tidak membuat jawaban benar ditolak', () => {
  const [ex] = buildPolaSession(loadPolaBank(DATA), { polaId: 3, count: 1, rng: () => 0 }).exercises;
  const key = ex.sentence.sentence;
  for (const invisible of ['\u200B', '\u200D', '\u2060', '\u00AD', '\u007F']) {
    assert.equal(
      judgePola(ex, `${invisible}${key}${invisible}`).verdict,
      'correct',
      `U+${invisible.codePointAt(0)?.toString(16)}`,
    );
  }
  // romaji dengan karakter tak terlihat harus tetap dikonversi ke kana
  const romaji = { ...ex, accepted: ['わたしはせんせいです'] };
  assert.equal(judgePola(romaji, 'watashi ha\u200B sensei desu').verdict, 'correct');
});

test('buildPolaSession: soal yang tampil sama tidak boleh punya kunci jawaban berbeda', () => {
  const bank = loadPolaBank(DATA);
  const seen = new Map<string, string>();
  for (let seed = 1; seed <= 300; seed++) {
    for (const ex of buildPolaSession(bank, { count: 20, rng: seededRng(seed) }).exercises) {
      const shown = `${ex.label} | ${ex.prompt}`;
      const keys = [...ex.accepted].sort().join(',');
      assert.ok(ex.prompt, `${ex.label}: soal tidak boleh kosong`);
      assert.equal(seen.get(shown) ?? keys, keys, `soal ambigu: ${shown}`);
      seen.set(shown, keys);
    }
  }
});
