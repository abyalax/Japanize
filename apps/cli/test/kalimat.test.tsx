/**
 * Tes end-to-end /kalimat (latihan pola kalimat dari paket @japanize/sentences) di Ink.
 * Soal diacak, jadi yang diuji adalah alur layar: umpan balik salah, lewati, ringkasan,
 * peringatan varian yang dilewati, dan galat argumen. Penilaian jawaban benar dites di pola.test.ts.
 */
/** biome-ignore-all lint/suspicious/noControlCharactersInRegex: <> */

import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';

// Tes tidak boleh memutar suara sungguhan: audio dimatikan lewat env (lihat lib/audio.ts).
process.env.JAPANIZE_AUDIO = 'off';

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
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const SAMPLE = resolve(import.meta.dirname, '../../../data/sample');
const stripAnsi = (text: string): string => text.replace(/\x1B\[[0-9;]*m/g, '');

async function boot() {
  const home = mkdtempSync(join(tmpdir(), 'japanize-kalimat-'));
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
    await sleep(100);
  };
  const command = async (line: string) => {
    await press('/');
    await press(line);
    await press('\r');
  };
  const cleanup = () => {
    instance.unmount();
    app.db.close();
    rmSync(home, { recursive: true, force: true });
  };
  await sleep(100);
  return { app, stdout, press, command, cleanup };
}

test('/kalimat: jawaban salah menampilkan kalimat kunci, lewati tercatat, ringkasan dihitung', async () => {
  const t = await boot();
  try {
    await t.press('\u001b');
    await sleep(50);
    await t.press('\u001b');
    await sleep(50);
    await t.command('kalimat 1 2');
    assert.match(stripAnsi(t.stdout.last), /Pola kalimat 1\/2/);
    assert.match(stripAnsi(t.stdout.last), /Susun kalimat Jepang dari:/);
    await sleep(200);

    // Jawaban salah: umpan balik memuat kalimat kunci (dipakai sebagai acuan, bukan dijawab ulang).
    await t.press('z');
    await t.press('z');
    await t.press('z');
    await t.press('\r');
    await sleep(300);
    const feedback = stripAnsi(t.stdout.last);
    assert.match(feedback, /Belum tepat\. Kalimat kunci: [^.\n]+\./);
    assert.match(feedback, /Jawabanmu: zzz/);

    // Lanjut ke soal kedua, lalu Enter kosong = lewati.
    await t.press('\r');
    assert.match(stripAnsi(t.stdout.last), /Pola kalimat 2\/2/);
    await t.press('\r');
    assert.match(stripAnsi(t.stdout.last), /Dilewati\./);

    // Lanjut dari umpan balik terakhir: ringkasan.
    await t.press('\r');
    const summary = stripAnsi(t.stdout.last);
    assert.match(summary, /Latihan pola selesai/);
    assert.match(summary, /Benar 0\/2 · akurasi 0% · dilewati 1/);
  } finally {
    t.cleanup();
  }
});

test('/kalimat 6: varian pola 6 yang kosakatanya belum lengkap dilaporkan di ringkasan', async () => {
  const t = await boot();
  try {
    await t.press('\u001b');
    await sleep(50);
    await t.press('\u001b');
    await sleep(50);
    await t.command('kalimat 6 1');
    assert.match(stripAnsi(t.stdout.last), /Susun kalimat Jepang dari:/);
    await t.press('\r'); // lewati
    await t.press('\r'); // lanjut -> ringkasan
    const summary = stripAnsi(t.stdout.last);
    assert.match(summary, /Varian yang dilewati/);
    assert.match(summary, /pola 6 varian pernyataan/);
  } finally {
    t.cleanup();
  }
});

test('/kalimat: argumen yang salah ditolak dengan pesan biasa, bukan crash', async () => {
  const t = await boot();
  try {
    await t.press('\u001b');
    await sleep(50);
    await t.press('\u001b');
    await sleep(50);
    await t.command('kalimat satu');
    assert.match(stripAnsi(t.stdout.last), /harus berupa angka/);
  } finally {
    t.cleanup();
  }
});
