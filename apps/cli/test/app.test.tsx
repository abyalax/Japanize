/**
 * Tes end-to-end Ink: merender <App> dengan stdin/stdout palsu, mengetik perintah, menjawab quiz,
 * lalu memeriksa layar dan isi SQLite. Memakai folder data sample bawaan repo.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import React from "react";
import { render } from "ink";
import { App } from "../src/App.js";
import { initContext } from "../src/lib/db.js";

class FakeStdin extends EventEmitter {
  isTTY = true;
  private data: string | null = null;
  write(chunk: string): void {
    this.data = chunk;
    this.emit("readable");
    this.emit("data", chunk);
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
  frames: string[] = [];
  write(frame: string): void {
    this.frames.push(frame);
  }
  get last(): string {
    return this.frames[this.frames.length - 1] ?? "";
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const SAMPLE = resolve(import.meta.dirname, "../../../data/sample");

async function boot(existingHome?: string) {
  const home = existingHome ?? mkdtempSync(join(tmpdir(), "japanize-test-"));
  process.env.JAPANIZE_HOME = home;
  const app = initContext(SAMPLE);
  const stdin = new FakeStdin();
  const stdout = new FakeStdout();
  const instance = render(<App app={app} />, {
    stdin: stdin as unknown as NodeJS.ReadStream,
    stdout: stdout as unknown as NodeJS.WriteStream,
    debug: true,
    exitOnCtrlC: false,
    patchConsole: false,
  });
  const press = async (text: string) => {
    stdin.write(text);
    await sleep(40);
  };
  const command = async (line: string) => {
    await press("/");
    await press(line);
    await press("\r");
  };
  const cleanup = (removeHome = true) => {
    instance.unmount();
    app.db.close();
    if (removeHome) rmSync(home, { recursive: true, force: true });
  };
  await sleep(100);
  return { app, home, stdout, press, command, cleanup };
}

const count = (db: { prepare: (s: string) => { get: () => unknown } }, table: string) =>
  (db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;

test("quiz ketik: soal, umpan balik, ringkasan, dan tersimpan ke database", async () => {
  const t = await boot();
  try {
    assert.match(t.stdout.last, /8 kata/);

    await t.command("quiz -n 3 --no-shuffle");
    assert.match(t.stdout.last, /Soal 1\/3/);
    assert.match(t.stdout.last, /saya/);

    await t.press("?"); // hint
    await t.press("\r");
    assert.match(t.stdout.last, /hint: /);

    await t.press("watashi");
    await t.press("\r");
    assert.match(t.stdout.last, /✓ Benar/);
    assert.match(t.stdout.last, /Soal 2\/3/);

    await t.press("anata");
    await t.press("\r");
    assert.match(t.stdout.last, /Soal 3\/3/);

    await t.press("gakusei");
    await t.press("\r");
    assert.match(t.stdout.last, /✗ Salah/);
    assert.match(t.stdout.last, /gakusei → がくせい/);
    assert.match(t.stdout.last, /Quiz selesai/);
    assert.match(t.stdout.last, /Akurasi/);
    assert.match(t.stdout.last, /67%/);
    assert.match(t.stdout.last, /Kata yang perlu diulang/);
    assert.match(t.stdout.last, /Ulangi 1 kata/);

    assert.equal(count(t.app.db, "quiz_sessions"), 1);
    assert.equal(count(t.app.db, "word_stats"), 3);
    assert.equal(count(t.app.db, "quiz_answers"), 3);

    // ulangi kata yang salah
    await t.press("y");
    assert.match(t.stdout.last, /Soal 1\/1/);
    await t.press("/skip");
    await t.press("\r");
    assert.match(t.stdout.last, /→ Dilewati/);
    assert.match(t.stdout.last, /Quiz selesai/);
    await t.press("n"); // tidak mengulang lagi -> kembali ke dashboard
    assert.match(t.stdout.last, /P1: Learning Engine/);
    assert.equal(count(t.app.db, "quiz_sessions"), 2);

    await t.command("stats");
    assert.match(t.stdout.last, /Kata lemah/);
    assert.match(t.stdout.last, /せんせい/);
    assert.match(t.stdout.last, /salah 2\/2/);
    assert.match(t.stdout.last, /Sesi terakhir/);

    await t.command("quiz --weak -n 1");
    assert.match(t.stdout.last, /Soal 1\/1/);
    assert.match(t.stdout.last, /guru, dosen/);
  } finally {
    t.cleanup();
  }
});

test("quiz pilihan ganda: pilihan salah format ditolak, /stop menghentikan", async () => {
  const t = await boot();
  try {
    await t.command("quiz -m choice -n 1 --no-shuffle");
    assert.match(t.stdout.last, /Soal 1\/1/);
    assert.match(t.stdout.last, /pilih/);
    await t.press("9");
    await t.press("\r");
    assert.match(t.stdout.last, /Ketik angka 1-/);
    await t.press("/stop");
    await t.press("\r");
    assert.match(t.stdout.last, /Quiz dihentikan/);
    assert.equal(count(t.app.db, "quiz_sessions"), 0); // belum ada jawaban -> tidak disimpan
  } finally {
    t.cleanup();
  }
});

test("quiz flashcard: Enter membuka jawaban, y menilai benar", async () => {
  const t = await boot();
  try {
    await t.command("quiz -m flash -n 1 --no-shuffle");
    assert.match(t.stdout.last, /Enter = lihat jawaban/);
    await t.press("\r");
    assert.match(t.stdout.last, /jawaban: /);
    assert.match(t.stdout.last, /ingat\? \(y\/n\)/);
    await t.press("y");
    await t.press("\r");
    assert.match(t.stdout.last, /Quiz selesai/);
    assert.match(t.stdout.last, /100%/);
    assert.equal(count(t.app.db, "quiz_sessions"), 1);
  } finally {
    t.cleanup();
  }
});

test("/add, /words, /edit, /rm mengelola kata buatan sendiri", async () => {
  const t = await boot();
  try {
    await t.command("add 2 inu | anjing");
    assert.match(t.stdout.last, /Ditambahkan: pelajaran 2 no\.4 — いぬ = anjing/);
    assert.match(t.stdout.last, /romaji → kana/);
    assert.match(t.stdout.last, /9 kata/);

    await t.command("words 2");
    assert.match(t.stdout.last, /いぬ/);
    assert.match(t.stdout.last, /\*/);

    await t.command("edit 2 4 ねこ | kucing");
    assert.match(t.stdout.last, /Diubah: pelajaran 2 no\.4 — ねこ = kucing/);
    await t.command("edit 2 1 x | y");
    assert.match(t.stdout.last, /file data/);

    await t.command("rm 2 4");
    assert.match(t.stdout.last, /Dihapus/);
    assert.match(t.stdout.last, /8 kata/);
  } finally {
    t.cleanup();
  }
});

test("kata buatan sendiri dan statistik bertahan setelah aplikasi dijalankan ulang", async () => {
  const t1 = await boot();
  await t1.command("add 1 hon | buku");
  assert.match(t1.stdout.last, /Ditambahkan: pelajaran 1 no\.6/);
  t1.cleanup(false); // simpan folder home
  const t2 = await boot(t1.home);
  try {
    assert.match(t2.stdout.last, /9 kata/); // deck di-import ulang, kata buatan tetap ada
    await t2.command("words 1");
    assert.match(t2.stdout.last, /ほん/);
  } finally {
    t2.cleanup();
  }
});
