/**
 * Tes end-to-end /kalimat (latihan pola kalimat dari paket @japanize/sentences) di Ink.
 * Soal diacak, jadi yang diuji adalah alur layar: umpan balik salah, lewati, ringkasan,
 * peringatan varian yang dilewati, dan galat argumen. Penilaian jawaban benar dites di pola.test.ts.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bootSampleApp, sleep } from './support/ink-harness.js';

const boot = () => bootSampleApp('japanize-kalimat-');

test('/kalimat: jawaban salah menampilkan kalimat kunci, lewati tercatat, ringkasan dihitung', async () => {
  const t = await boot();
  try {
    await t.escapeTwice();
    await t.command('kalimat 1 2');
    assert.match(t.stdout.text, /Pola kalimat 1\/2/);
    assert.match(t.stdout.text, /Susun kalimat Jepang dari:/);
    await sleep(200);

    // Jawaban salah: umpan balik memuat kalimat kunci (dipakai sebagai acuan, bukan dijawab ulang).
    await t.press('z');
    await t.press('z');
    await t.press('z');
    await t.press('\r');
    await sleep(300);
    const feedback = t.stdout.text;
    assert.match(feedback, /Belum tepat\. Kalimat kunci: [^.\n]+\./);
    assert.match(feedback, /Jawabanmu: zzz/);

    // Lanjut ke soal kedua, lalu Enter kosong = lewati.
    await t.press('\r');
    assert.match(t.stdout.text, /Pola kalimat 2\/2/);
    await t.press('\r');
    assert.match(t.stdout.text, /Dilewati\./);

    // Lanjut dari umpan balik terakhir: ringkasan.
    await t.press('\r');
    const summary = t.stdout.text;
    assert.match(summary, /Latihan pola selesai/);
    assert.match(summary, /Benar 0\/2 · akurasi 0% · dilewati 1/);
  } finally {
    t.cleanup();
  }
});

test('/kalimat 6: varian pola 6 yang kosakatanya belum lengkap dilaporkan di ringkasan', async () => {
  const t = await boot();
  try {
    await t.escapeTwice();
    await t.command('kalimat 6 1');
    assert.match(t.stdout.text, /Susun kalimat Jepang dari:/);
    await t.press('\r'); // lewati
    await t.press('\r'); // lanjut -> ringkasan
    const summary = t.stdout.text;
    assert.match(summary, /Varian yang dilewati/);
    assert.match(summary, /pola 6 varian pernyataan/);
  } finally {
    t.cleanup();
  }
});

test('/kalimat: argumen yang salah ditolak dengan pesan biasa, bukan crash', async () => {
  const t = await boot();
  try {
    await t.escapeTwice();
    await t.command('kalimat satu');
    assert.match(t.stdout.text, /harus berupa angka/);
  } finally {
    t.cleanup();
  }
});
