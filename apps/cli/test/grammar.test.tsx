/**
 * Tes end-to-end Grammar Engine (P2) di Ink: /patterns, /build, /translate (kedua arah), /gstats.
 * Soal diacak, jadi jawaban dicari dari seed berdasarkan kalimat soal yang tampil di layar.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getGrammarMistakes, getPatternStats } from '@japanize/database';
import type { GrammarExample } from '@japanize/shared';
import { act } from 'react';
import { bundledGrammar } from '../src/shared/lib/grammar.js';
import { bootSampleApp } from './support/ink-harness.js';

const EXAMPLES: GrammarExample[] = bundledGrammar().flatMap((p) => p.examples);

async function boot() {
  const { stdout, ...base } = await bootSampleApp('japanize-grammar-');

  /** contoh yang sedang tampil, dicari dari kalimat setelah "Terjemahkan:" */
  const currentExample = (): GrammarExample => {
    const prompt = /Terjemahkan: (.+)/.exec(stdout.text)?.[1]?.trim() ?? '';
    const found = EXAMPLES.find((e) => prompt.startsWith(e.idn) || prompt.startsWith(e.ja));
    assert.ok(found, `soal tidak dikenali: ${prompt}`);
    return found;
  };

  /** label [n] untuk tiap potongan pada urutan `order` (potongan kembar dipakai satu per satu) */
  const labelsFor = (order: string[]): string[] => {
    const labels = [...stdout.text.matchAll(/\[(\d)\] (\S+)/g)].map((m) => ({ n: m[1], t: m[2] }));
    const used = new Set<number>();
    return order.map((token) => {
      const idx = labels.findIndex((l, i) => l.t === token && !used.has(i));
      assert.notEqual(idx, -1, `potongan ${token} tidak ada di layar`);
      used.add(idx);
      return labels[idx].n;
    });
  };
  return { ...base, stdout, currentExample, labelsFor };
}

test('/patterns: daftar, detail, dan id pola yang salah dilaporkan', async () => {
  const t = await boot();
  try {
    await t.escapeTwice();
    await t.command('patterns');
    assert.match(t.stdout.text, new RegExp(`Pola grammar \\(${bundledGrammar().length}\\)`));
    assert.match(t.stdout.text, /n-wa-n-desu/);

    await t.command('patterns wo-object');
    assert.match(t.stdout.text, /objek \+ を \+ kegiatan/);
    assert.match(t.stdout.text, /Contoh/);

    await t.press('\u001b');
    await t.command('build nggak-ada');
    assert.match(t.stdout.text, /Pola 'nggak-ada' tidak ditemukan/);
  } finally {
    t.cleanup();
  }
});

test('/build: susunan benar, susunan salah + kunci, ringkasan, dan tercatat di SQLite', async () => {
  const t = await boot();
  try {
    await t.escapeTwice();
    await t.command('build n-wa-n-desu 2');
    assert.match(t.stdout.text, /Susun kalimat 1\/2.*/);

    let e = t.currentExample();
    for (const n of t.labelsFor(e.tokens)) await t.press(n);
    assert.match(t.stdout.text, /Enter kirim/);
    await t.press('\r');
    assert.match(t.stdout.text, /✓ Benar!/);
    await t.press('\r');

    assert.match(t.stdout.text, /Susun kalimat 2\/2.*/);
    e = t.currentExample();
    for (const n of t.labelsFor([...e.tokens].reverse())) await t.press(n);
    await t.press('\r');
    assert.match(t.stdout.text, /Kunci: /);
    await t.press('\r');

    assert.match(t.stdout.text, /Sesi selesai/);
    assert.match(t.stdout.text, /Akurasi 50%/);

    const stat = getPatternStats(t.app.db).find((s) => s.patternId === 'n-wa-n-desu');
    assert.deepEqual([stat?.correct, stat?.seen], [1, 2]);
    const mistakes = getGrammarMistakes(t.app.db);
    assert.equal(mistakes.length, 1);
    assert.equal(mistakes[0].exercise, 'builder');
    assert.equal(mistakes[0].kind, 'order');
  } finally {
    t.cleanup();
  }
});

test('/build: undo, kosongkan, dan petunjuk tidak merusak sesi', async () => {
  const t = await boot();
  try {
    await t.escapeTwice();
    await t.command('build to-and 1');
    const e = t.currentExample();
    const [first, second, ...rest] = t.labelsFor(e.tokens);
    await t.press('h');
    await t.press(first);
    await t.press(second);
    await t.press('u'); // undo satu
    await t.press('c'); // kosongkan semua
    assert.match(t.stdout.text, /\(kosong\)/);
    for (const n of [first, second, ...rest]) await t.press(n);
    await t.press('\r');
    assert.match(t.stdout.text, /✓ Benar!/);
  } finally {
    t.cleanup();
  }
});

test('/translate id-ja: jawaban benar, lalu Enter kosong = dilewati', async () => {
  const t = await boot();
  try {
    await t.escapeTwice();
    await t.command('translate id-ja to-and 2');
    assert.match(t.stdout.text, /Terjemahan Indonesia → Jepang 1\/2.*/);
    const e = t.currentExample();
    await t.press(e.ja);
    await t.press('\r');
    assert.match(t.stdout.text, /✓ Benar!/);
    await t.press('\r');
    await t.press('\r'); // jawaban kosong
    assert.match(t.stdout.text, /Dilewati/);
    await t.press('\r');
    assert.match(t.stdout.text, /Akurasi 50%/);

    const kinds = getGrammarMistakes(t.app.db).map((m) => m.kind);
    assert.deepEqual(kinds, ['skipped']);
  } finally {
    t.cleanup();
  }
});

test("/translate ja-id: '/' dan '?' di jawaban tidak membuka PALETTE./help", async () => {
  const t = await boot();
  try {
    await t.escapeTwice();
    await t.command('translate ja-id ka-question 1');
    assert.match(t.stdout.text, /Terjemahan Jepang → Indonesia 1\/1.*/);
    const e = t.currentExample();
    await t.press('apakah ?/ ');
    assert.doesNotMatch(t.stdout.text, /Daftar perintah/);
    assert.match(t.stdout.text, /apakah \?\//);
    for (let i = 0; i < 11; i++) await t.press('\u007f');
    await t.press(e.idn);
    await t.press('\r');
    assert.match(t.stdout.text, /✓ Benar!/);

    // setelah sesi selesai, pintasan global aktif lagi
    await t.press('\r');
    assert.match(t.stdout.text, /Sesi selesai/);
    // Pintasan global dipasang ulang di useEffect setelah sesi selesai; act() menjalankan efek itu.
    await act(async () => {});
    await t.press('?');
    // Bantuan lebih tinggi dari viewport, jadi yang terlihat adalah bagian akhirnya.
    assert.match(t.stdout.text, /Esc atau \/clear untuk kembali/);
  } finally {
    t.cleanup();
  }
});

test('/gstats: ringkasan akurasi per pola dan kesalahan', async () => {
  const t = await boot();
  try {
    await t.escapeTwice();
    await t.command('gstats');
    assert.match(t.stdout.text, /Belum ada latihan/);

    await t.press('\u001b');
    await t.command('translate id-ja n-wa-n-desu 1');
    await t.press('salah total');
    await t.press('\r');
    await t.press('\r');
    await t.press('\u001b');

    await t.command('gstats');
    assert.match(t.stdout.text, /Statistik grammar/);
    assert.match(t.stdout.text, /0\/1/);
    assert.match(t.stdout.text, /Kesalahan \(1\)/);
    assert.match(t.stdout.text, /Kunci|→/);
  } finally {
    t.cleanup();
  }
});
