import { boot, count } from '../support/app-boot.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';

test('quiz ketik: soal, umpan balik, ringkasan, dan tersimpan ke database', async () => {
  const t = await boot();
  try {
    assert.match(t.stdout.text, /kata/);

    await t.command('quiz -n 3 --no-shuffle');
    assert.match(t.stdout.text, /Soal 1\/3/);

    await t.press('?'); // hint
    await t.pressEnter();
    assert.match(t.stdout.text, /Hint: /);

    await t.press('watashi');
    await t.pressEnter();
    assert.match(t.stdout.text, /Soal 2\/3/);

    await t.press('anata');
    await t.pressEnter();
    assert.match(t.stdout.text, /Soal 3\/3/);

    await t.press('gakusei');
    await t.pressEnter();
    assert.match(t.stdout.text, /Quiz selesai/);
    assert.match(t.stdout.text, /Akurasi/);
    assert.match(t.stdout.text, /Kata yang perlu diulang/);

    assert.equal(count(t.app.db, 'quiz_sessions'), 1);
    // Kata 'orang itu' kini punya dua kartu (あのひと dan あのかた) dengan arti yang sama, sehingga
    // quiz menggabungkannya menjadi satu soal dengan dua jawaban; statistik tetap dicatat per kartu.
    assert.equal(count(t.app.db, 'word_stats'), 4);
    // satu baris per kartu: soal 'orang itu' berisi dua kartu, jadi 4 baris jawaban untuk 3 soal
    assert.equal(count(t.app.db, 'quiz_answers'), 4);

    // ulangi kata yang salah: y hanya menyorot pilihan, Enter yang menjalankannya
    await t.press('y');
    assert.match(t.stdout.text, /\(Enter to confirm\)/);
    await t.pressEnter();
    assert.match(t.stdout.text, /Soal 1\/1/);
    await t.press('/skip');
    await t.pressEnter();
    assert.match(t.stdout.text, /→ Dilewati/);
    assert.match(t.stdout.text, /Quiz selesai/);
    await t.press('n'); // n hanya menyorot pilihan N, belum kembali
    assert.match(t.stdout.text, /\(Enter to confirm\)/);
    await t.pressEnter(); // Enter menjalankan N -> kembali ke dashboard
    assert.match(t.stdout.text, /japanize\s+v0\.1\.0/); // dashboard (header baru)
    assert.equal(count(t.app.db, 'quiz_sessions'), 2);

    await t.command('stats vocabulary');
    assert.match(t.stdout.text, /Weakest words/);
    await t.press('6');
    assert.match(t.stdout.text, /page 1\/1/);

    await t.command('quiz --weak -n 1');
    assert.match(t.stdout.text, /Soal 1\/1/);
  } finally {
    t.cleanup();
  }
});

test('quiz pilihan ganda: pilihan salah format ditolak, /stop menghentikan', async () => {
  const t = await boot();
  try {
    await t.command('quiz -m choice -n 1 --no-shuffle');
    assert.match(t.stdout.text, /Soal 1\/1/);
    assert.match(t.stdout.text, /pilih/);
    await t.press('9');
    await t.pressEnter();
    await t.instance.waitUntilRenderFlush();
    assert.match(t.stdout.text, /Soal 1\/1/); // still on same question (input rejected)
    await t.press('/stop');
    await t.pressEnter();
    assert.match(t.stdout.text, /Quiz dihentikan/);
    assert.equal(count(t.app.db, 'quiz_sessions'), 0); // belum ada jawaban -> tidak disimpan
  } finally {
    t.cleanup();
  }
});

test('quiz flashcard: Enter membuka jawaban, y menilai benar', async () => {
  const t = await boot();
  try {
    await t.command('quiz -m flash -n 1 --no-shuffle');
    assert.match(t.stdout.text, /Enter = lihat jawaban/);
    await t.pressEnter();
    assert.match(t.stdout.text, /jawaban: /);
    assert.match(t.stdout.text, /Ingat jawaban ini\?/);
    await t.press('y');
    await t.pressEnter();
    assert.match(t.stdout.text, /Quiz selesai/);
    assert.match(t.stdout.text, /100%/);
    assert.equal(count(t.app.db, 'quiz_sessions'), 1);
  } finally {
    t.cleanup();
  }
});

test('quiz: Esc menghentikan sesi lalu Esc di ringkasan kembali ke dashboard', async () => {
  const t = await boot();
  try {
    await t.command('quiz -n 3 --no-shuffle');
    assert.match(t.stdout.text, /Soal 1\/3/);

    await t.press('\u001b'); // Esc saat menjawab
    assert.match(t.stdout.text, /Quiz dihentikan/);

    await t.press('\u001b'); // Esc di ringkasan
    assert.match(t.stdout.text, /japanize\s+v0\.1\.0/);
  } finally {
    t.cleanup();
  }
});

test('quiz: "/" di dalam jawaban tidak membuka command palette', async () => {
  const t = await boot();
  try {
    await t.command('quiz -n 2 --no-shuffle');
    await t.press('a');
    await t.press('/'); // tombol "/" sendiri, seperti penekanan tombol sungguhan
    assert.match(t.stdout.text, /Esc untuk batal/);
    await t.press('\u001b'); // Esc menutup palette saja, sesi quiz tetap jalan
    assert.match(t.stdout.text, /Soal 1\/2/);
  } finally {
    t.cleanup();
  }
});

test('ringkasan quiz: Enter tanpa pilihan y/N = N, kembali ke dashboard', async () => {
  const t = await boot();
  try {
    await t.command('quiz -n 1 --no-shuffle');
    await t.press('zzz');
    await t.pressEnter();
    assert.match(t.stdout.text, /○ Yes \/ ○ No/);
    await t.pressEnter();
    assert.match(t.stdout.text, /japanize\s+v0\.1\.0/);
  } finally {
    t.cleanup();
  }
});
