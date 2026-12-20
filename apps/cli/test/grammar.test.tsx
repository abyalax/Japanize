/**
 * Tes end-to-end Grammar Engine (P2) di Ink: /patterns, /build, /translate (kedua arah), /gstats.
 * Soal diacak, jadi jawaban dicari dari seed berdasarkan kalimat soal yang tampil di layar.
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

import { getGrammarMistakes, getPatternStats } from '@japanize/database';
import type { GrammarExample } from '@japanize/shared';
import { render } from 'ink';
import { App } from '../src/App.js';
import { initContext } from '../src/lib/db.js';
import { bundledGrammar } from '../src/lib/grammar.js';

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
const EXAMPLES: GrammarExample[] = bundledGrammar().flatMap((p) => p.examples);

async function boot() {
  const home = mkdtempSync(join(tmpdir(), 'japanize-grammar-'));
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

  /** contoh yang sedang tampil, dicari dari kalimat setelah "Terjemahkan:" */
  const currentExample = (): GrammarExample => {
    // Strip ANSI escape codes from the output
    const stripped = stdout.last.replace(/\x1B\[[0-9;]*m/g, '');
    const prompt = /Terjemahkan: (.+)/.exec(stripped)?.[1]?.trim() ?? '';
    const found = EXAMPLES.find((e) => prompt.startsWith(e.idn) || prompt.startsWith(e.ja));
    assert.ok(found, `soal tidak dikenali: ${prompt}`);
    return found;
  };

  /** Strip ANSI escape codes from output for assertions */
  const stripAnsi = (text: string): string => text.replace(/\x1B\[[0-9;]*m/g, '');
  /** label [n] untuk tiap potongan pada urutan `order` (potongan kembar dipakai satu per satu) */
  const labelsFor = (order: string[]): string[] => {
    const stripped = stdout.last.replace(/\x1B\[[0-9;]*m/g, '');
    const labels = [...stripped.matchAll(/\[(\d)\] (\S+)/g)].map((m) => ({ n: m[1], t: m[2] }));
    const used = new Set<number>();
    return order.map((token) => {
      const idx = labels.findIndex((l, i) => l.t === token && !used.has(i));
      assert.notEqual(idx, -1, `potongan ${token} tidak ada di layar`);
      used.add(idx);
      return labels[idx].n;
    });
  };
  return { app, stdout, press, command, cleanup, currentExample, labelsFor, stripAnsi };
}

test('/patterns: daftar, detail, dan id pola yang salah dilaporkan', async () => {
  const t = await boot();
  try {
    await t.command('patterns');
    assert.match(t.stripAnsi(t.stdout.last), /Pola grammar \(15\)/);
    assert.match(t.stripAnsi(t.stdout.last), /n-wa-n-desu/);

    await t.command('patterns wo-object');
    await sleep(150);
    assert.match(t.stripAnsi(t.stdout.last), /N を Vます/);
    assert.match(t.stripAnsi(t.stdout.last), /Contoh/);

    await t.press('\u001b');
    await t.command('build nggak-ada');
    assert.match(t.stripAnsi(t.stdout.last), /Pola 'nggak-ada' tidak ditemukan/);
  } finally {
    t.cleanup();
  }
});

test('/build: susunan benar, susunan salah + kunci, ringkasan, dan tercatat di SQLite', async () => {
  const t = await boot();
  try {
    await t.press('\u001b');
    await sleep(50);
    await t.press('\u001b');
    await sleep(50);
    await t.command('build n-wa-n-desu 2');
    assert.match(t.stripAnsi(t.stdout.last), /Susun kalimat 1\/2.*/);

    let e = t.currentExample();
    for (const n of t.labelsFor(e.tokens)) await t.press(n);
    assert.match(t.stripAnsi(t.stdout.last), /Enter kirim/);
    await t.press('\r');
    assert.match(t.stripAnsi(t.stdout.last), /✓ Benar!/);
    await t.press('\r');

    assert.match(t.stripAnsi(t.stdout.last), /Susun kalimat 2\/2.*/);
    e = t.currentExample();
    for (const n of t.labelsFor([...e.tokens].reverse())) await t.press(n);
    await t.press('\r');
    assert.match(t.stripAnsi(t.stdout.last), /Kunci: /);
    await t.press('\r');

    assert.match(t.stripAnsi(t.stdout.last), /Sesi selesai/);
    assert.match(t.stripAnsi(t.stdout.last), /Akurasi 50%/);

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
    await t.press('\u001b');
    await sleep(50);
    await t.press('\u001b');
    await sleep(50);
    await t.command('build to-and 1');
    const e = t.currentExample();
    const [first, second, ...rest] = t.labelsFor(e.tokens);
    await t.press('h');
    await t.press(first);
    await t.press(second);
    await t.press('u'); // undo satu
    await t.press('c'); // kosongkan semua
    assert.match(t.stripAnsi(t.stdout.last), /\(kosong\)/);
    for (const n of [first, second, ...rest]) await t.press(n);
    await t.press('\r');
    assert.match(t.stripAnsi(t.stdout.last), /✓ Benar!/);
  } finally {
    t.cleanup();
  }
});

test('/translate id-ja: jawaban benar, lalu Enter kosong = dilewati', async () => {
  const t = await boot();
  try {
    await t.press('\u001b');
    await sleep(50);
    await t.press('\u001b');
    await sleep(50);
    await t.command('translate id-ja to-and 2');
    assert.match(t.stripAnsi(t.stdout.last), /Terjemahan Indonesia → Jepang 1\/2.*/);
    const e = t.currentExample();
    await t.press(e.ja);
    await t.press('\r');
    assert.match(t.stripAnsi(t.stdout.last), /✓ Benar!/);
    await t.press('\r');
    await t.press('\r'); // jawaban kosong
    assert.match(t.stripAnsi(t.stdout.last), /Dilewati/);
    await t.press('\r');
    assert.match(t.stripAnsi(t.stdout.last), /Akurasi 50%/);

    const kinds = getGrammarMistakes(t.app.db).map((m) => m.kind);
    assert.deepEqual(kinds, ['skipped']);
  } finally {
    t.cleanup();
  }
});

test("/translate ja-id: '/' dan '?' di jawaban tidak membuka PALETTE./help", async () => {
  const t = await boot();
  try {
    await t.press('\u001b');
    await sleep(50);
    await t.press('\u001b');
    await sleep(50);
    await t.command('translate ja-id ka-question 1');
    assert.match(t.stripAnsi(t.stdout.last), /Terjemahan Jepang → Indonesia 1\/1.*/);
    const e = t.currentExample();
    await t.press('apakah ?/ ');
    assert.doesNotMatch(t.stripAnsi(t.stdout.last), /Daftar perintah/);
    assert.match(t.stripAnsi(t.stdout.last), /apakah \?\//);
    for (let i = 0; i < 11; i++) await t.press('\u007f');
    await t.press(e.idn);
    await t.press('\r');
    assert.match(t.stripAnsi(t.stdout.last), /✓ Benar!/);

    // setelah sesi selesai, pintasan global aktif lagi
    await t.press('\r');
    assert.match(t.stripAnsi(t.stdout.last), /Sesi selesai/);
    await t.press('?');
    assert.match(t.stripAnsi(t.stdout.last), /Daftar perintah|Perintah/);
  } finally {
    t.cleanup();
  }
});

test('/gstats: ringkasan akurasi per pola dan kesalahan', async () => {
  const t = await boot();
  try {
    await t.command('gstats');
    assert.match(t.stripAnsi(t.stdout.last), /Belum ada latihan/);

    await t.press('\u001b');
    await t.command('translate id-ja n-wa-n-desu 1');
    await t.press('salah total');
    await t.press('\r');
    await t.press('\r');
    await t.press('\u001b');

    await t.command('gstats');
    assert.match(t.stripAnsi(t.stdout.last), /Statistik grammar/);
    assert.match(t.stripAnsi(t.stdout.last), /0\/1/);
    assert.match(t.stripAnsi(t.stdout.last), /Kesalahan \(1\)/);
    assert.match(t.stripAnsi(t.stdout.last), /Kunci|→/);
  } finally {
    t.cleanup();
  }
});
