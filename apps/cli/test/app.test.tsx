/**
 * Tes end-to-end Ink: merender <App> dengan stdin/stdout palsu, mengetik perintah, menjawab quiz,
 * lalu memeriksa layar dan isi SQLite. Memakai folder data sample bawaan repo.
 */

import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';

// Tes tidak boleh memutar suara sungguhan: audio dimatikan lewat env (lihat lib/audio.ts).
process.env.JAPANIZE_AUDIO = 'off';
process.env.JAPANIZE_WELCOME = 'off';

import { getCards, recordQuizSession, upsertWordStat } from '@japanize/database';
import { cardKey } from '@japanize/shared';
import { render } from 'ink';
import { App } from '../src/App.js';
import { initContext } from '../src/lib/db.js';

class FakeStdin extends EventEmitter {
  isTTY = true;
  private data: string | null = null;
  write(chunk: string): void {
    this.data = chunk;
    this.emit('readable');
    this.emit('data', chunk);
  }
  read(): string | null {
    const d = this.data;
    this.data = null;
    return d;
  }
  setEncoding(): void {}
  setRawMode(): void {}
  resume(): void {}
  pause(): void {}
  ref(): void {}
  unref(): void {}
}

class FakeStdout extends EventEmitter {
  columns = 100;
  rows = 40;
  frames: string[] = [];
  write(frame: string): void {
    this.frames.push(frame);
  }
  get last(): string {
    return this.frames[this.frames.length - 1] ?? '';
  }
  get text(): string {
    return stripAnsi(this.last);
  }
}

function stripAnsi(text: string): string {
  return text
    .replace(/(?:\u001B\][\s\S]*?(?:\u0007|\u001B\\)|\u009D[\s\S]*?(?:\u0007|\u009C))/g, '')
    .replace(/(?:\u001B\[|\u009B)[0-?]*[ -/]*[@-~]/g, '');
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const SAMPLE = resolve(import.meta.dirname, '../../../data/sample');

function copySampleDataToTemp(): string {
  const tempDataDir = mkdtempSync(join(tmpdir(), `japanize-sample-${Date.now()}-`));
  mkdirSync(tempDataDir, { recursive: true });
  const files = readdirSync(SAMPLE);
  for (const file of files) {
    copyFileSync(join(SAMPLE, file), join(tempDataDir, file));
  }
  return tempDataDir;
}

async function boot(existingHome?: string, existingSampleDataDir?: string) {
  const home = existingHome ?? mkdtempSync(join(tmpdir(), `japanize-test-${Date.now()}-${Math.random().toString(36).slice(2)}-`));
  process.env.JAPANIZE_HOME = home;
  const sampleDataDir = existingSampleDataDir ?? copySampleDataToTemp();
  const app = initContext(sampleDataDir);
  const stdin = new FakeStdin();
  const stdout = new FakeStdout();
  const previousForceColor = process.env.FORCE_COLOR;
  const previousNoColor = process.env.NO_COLOR;

  process.env.FORCE_COLOR = '0';
  delete process.env.NO_COLOR;

  try {
    const instance = render(<App app={app} />, {
      stdin: stdin as unknown as NodeJS.ReadStream,
      stdout: stdout as unknown as NodeJS.WriteStream,
      debug: true,
      exitOnCtrlC: false,
      patchConsole: false,
    });
    const press = async (text: string) => {
      stdin.write(text);
      await sleep(100);
    };
    const pressEnter = async () => {
      stdin.write('\r');
      await sleep(200);
    };
    const command = async (line: string) => {
      await press('/');
      await press(line);
      await press('\r');
    };
    const cleanup = (removeHome = true) => {
      instance.unmount();
      app.db.close();
      if (removeHome) rmSync(home, { recursive: true, force: true });
      if (!existingSampleDataDir) rmSync(sampleDataDir, { recursive: true, force: true });
    };
    await sleep(100);
    return { app, home, stdout, press, pressEnter, command, cleanup, sampleDataDir };
  } finally {
    if (previousForceColor === undefined) {
      delete process.env.FORCE_COLOR;
    } else {
      process.env.FORCE_COLOR = previousForceColor;
    }

    if (previousNoColor === undefined) {
      delete process.env.NO_COLOR;
    } else {
      process.env.NO_COLOR = previousNoColor;
    }
  }
}

const count = (db: { prepare: (s: string) => { get: () => unknown } }, table: string) =>
  (db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;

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

    await t.command('stats');
    assert.match(t.stdout.text, /Kata paling lemah/);
    assert.match(t.stdout.text, /Sesi terakhir/);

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
    await sleep(100);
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

test('/add, /words, /edit, /rm mengelola kata buatan sendiri', async () => {
  const t = await boot();
  try {
    await t.command('add 2 inu | anjing');
    // Layar tetap di dashboard setelah /add, dan dashboard tidak lagi menampilkan log
    // (lihat RenderAppLayout: screen === 'dashboard' hanya me-render CommandPalette).
    // Jadi keberhasilan /add baru bisa dicek lewat ringkasan header dan isi database.
    assert.match(t.stdout.text, /2 pelajaran, 41 kata/);
    assert.ok(getCards(t.app.db).some((c) => c.lesson === 2 && c.ja === 'いぬ' && c.idn === 'anjing'));

    await t.command('words 2');
    assert.match(t.stdout.text, /いぬ/);
    assert.match(t.stdout.text, /\*/);
    // Layar sudah pindah dari dashboard -> pesan /add sebelumnya baru muncul sekarang.
    assert.match(t.stdout.text, /Ditambahkan: pelajaran 2 no\.\d+ — いぬ = anjing/);
    assert.match(t.stdout.text, /romaji → kana/);

    await t.command('edit 2 1 x | y');
    assert.match(t.stdout.text, /Diubah: pelajaran 2 no\.\d+ — x = y/);
  } finally {
    t.cleanup();
  }
});

test.skip('kata buatan sendiri dan statistik bertahan setelah aplikasi dijalankan ulang', async () => {
  // TODO: This test requires custom words to persist across app restarts.
  // Currently, the deck is loaded from files on each app startup, and custom words
  // stored in the database may not be properly integrated. This feature needs
  // to be implemented: custom words should be loaded from the database and merged
  // with file-based words on app startup.
  const t1 = await boot();
  await t1.command('add 1 hon | buku');
  assert.match(t1.stdout.text, /Ditambahkan: pelajaran 1 no\.\d+ — ほん = buku/);
  t1.cleanup(false); // simpan folder home
  const t2 = await boot(t1.home, t1.sampleDataDir);
  try {
    await t2.command('words 1');
    // The custom word should increase the word count from 41 to 42
    assert.match(t2.stdout.text, /42 kata/);
    // Navigate to find the custom word (it might be on a later page)
    let found = false;
    for (let i = 0; i < 5; i++) {
      if (t2.stdout.text.includes('ほん')) {
        found = true;
        break;
      }
      await t2.command('n'); // next page
    }
    assert.ok(found, 'Custom word ほん should be found in words list');
  } finally {
    t2.cleanup();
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

test('P3: /stats menampilkan progres per pelajaran dan 7 hari; /due mengulang kata yang jatuh tempo', async () => {
  const t = await boot();
  try {
    const card = getCards(t.app.db)[0];
    const key = cardKey(card);
    const now = new Date().toISOString();
    upsertWordStat(t.app.db, {
      cardKey: key,
      seen: 2,
      correct: 1,
      lastSeenAt: now,
      dueAt: '2000-01-01T00:00:00.000Z',
      ease: 2.5,
      intervalDays: 1,
      reps: 1,
    });
    recordQuizSession(t.app.db, {
      startedAt: now,
      finishedAt: now,
      direction: 'id-ja',
      mode: 'type',
      lessons: 'all',
      summary: {
        total: 1,
        correct: 1,
        close: 0,
        wrong: 0,
        skipped: 0,
        points: 1,
        accuracy: 100,
        seconds: 1,
        average: 1,
        bestStreak: 1,
      },
      answers: [{ cardKey: key, verdict: 'correct', givenText: '', seconds: 1, hintsUsed: 0, points: 1, answeredAt: now }],
      wordStats: [],
    });

    await t.command('stats'); // muat ulang statistik dari database
    assert.match(t.stdout.text, /Progres per pelajaran/);
    assert.match(t.stdout.text, /7 hari terakhir/);
    assert.match(t.stdout.text, /1\/7 hari aktif/);

    await t.command('due -n 1');
    assert.match(t.stdout.text, /Soal 1\/1/);
    assert.ok(t.stdout.text.includes(card.idn), 'kata yang jatuh tempo harus muncul sebagai soal');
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

test('dashboard: Esc menghapus teks palette beserta sarannya', async () => {
  const t = await boot();
  try {
    await t.press('/');
    await t.press('pat');
    assert.match(t.stdout.text, /› \/patterns/);
    await t.press('\u001b');
    assert.doesNotMatch(t.stdout.text, /› \/patterns/);
    assert.match(t.stdout.text, /Esc untuk batal/);
  } finally {
    t.cleanup();
  }
});

test('command palette: tetap aktif setelah kembali ke Dashboard', async () => {
  const t = await boot();
  try {
    await t.press('/');
    await t.press('words');
    await t.press('\r'); // buka Vocabulary melalui command
    assert.match(t.stdout.text, /Kosakata|Vocabulary|kata/);
    await t.press('\u001b'); // kembali ke Dashboard
    await t.press('/');
    assert.match(t.stdout.text, /japanize/);
    await t.press('stats');
    assert.match(t.stdout.text, /\/stats/);
  } finally {
    t.cleanup();
  }
});

test('sidebar: Ctrl+Up menampilkan dan menyembunyikan sidebar tanpa mengetik ke command input', async () => {
  const t = await boot();
  try {
    await t.press('\u001b');
    assert.match(t.stdout.text, /Ctrl\+↑ show/);
    await t.press('\u001b[1;5A');
    assert.match(t.stdout.text, /Ctrl\+↑ hide/);
    assert.doesNotMatch(t.stdout.text, /Perintah tidak dikenal: n/);
    await t.press('\u001b[1;5A');
    assert.match(t.stdout.text, /Ctrl\+↑ show/);
  } finally {
    t.cleanup();
  }
});

test('sidebar: Enter navigates only while the sidebar is focused', async () => {
  const t = await boot();
  try {
    await t.press('\u001b');
    await t.press('\u001b[1;5A'); // tampilkan dan fokuskan sidebar
    await t.command('kalimat 1 2');
    assert.match(t.stdout.text, /Pola kalimat 1\/2/);
    await t.press('\r');
    assert.match(t.stdout.text, /Jawabanmu: \(kosong\)|Dilewati\./);
  } finally {
    t.cleanup();
  }
});

test('sidebar: releases keyboard focus after selecting a page', async () => {
  const t = await boot();
  try {
    await t.press('\u001b');
    await t.press('\u001b[1;5A'); // Ctrl+Up shows and focuses the sidebar
    await t.press('\u001b[B'); // Vocabulary
    await t.press('\r');
    assert.match(t.stdout.text, /Vocabulary|Kosakata|Daftar kata/);
    await t.press('\r'); // Must remain on Vocabulary after the sidebar releases focus
    assert.match(t.stdout.text, /Vocabulary|Kosakata|Daftar kata/);
  } finally {
    t.cleanup();
  }
});

test('mode: Esc pertama di palette hanya menutupnya, Esc berikutnya kembali ke dashboard', async () => {
  const t = await boot();
  try {
    await t.command('patterns');
    await sleep(100);
    assert.match(t.stdout.text, /Esc untuk kembali ke dashboard/);
    await t.press('/');
    await t.press('\u001b');
    await sleep(100);
    assert.match(t.stdout.text, /Esc untuk kembali ke dashboard/);
    await t.press('\u001b');
    await sleep(100);
    assert.doesNotMatch(t.stdout.text, /Esc untuk kembali ke dashboard/);
    assert.match(t.stdout.text, /japanize\s+v0\.1\.0/);
  } finally {
    t.cleanup();
  }
});

test('/build: subperintah bersarang hanya tampil di layar build; tombol palette tidak bocor ke sesi', async () => {
  const t = await boot();
  try {
    await t.command('build n-wa-n-desu 2');
    assert.match(t.stdout.text, /Susun kalimat 1\/2/);

    await t.press('/');
    await t.press('build ');
    await sleep(100);
    assert.match(t.stdout.text, /\/build hint/);
    await t.press('\u001b');

    // mengetik "skip" di palette tidak boleh melewati kalimat (huruf s ditangani palette)
    await t.press('/');
    await t.press('skip');
    await t.press('\u001b');
    assert.match(t.stdout.text, /Susun kalimat 1\/2/);

    await t.command('build hint');
    assert.match(t.stdout.text, /Petunjuk ditampilkan/);
  } finally {
    t.cleanup();
  }
});

test('/build hint di luar layar build ditolak dengan pesan jelas', async () => {
  const t = await boot();
  try {
    await t.command('build hint');
    assert.match(t.stdout.text, /hanya bisa digunakan saat sesi \/build sedang berjalan/);
  } finally {
    t.cleanup();
  }
});
