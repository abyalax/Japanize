import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import type { audio } from '@japanize/core';
import { DEFAULT_SETTINGS, type Settings } from '@japanize/shared';
import { AudioService } from '../src/lib/audio.js';
import { parseQuizArgs, UsageError } from '../src/lib/quiz.js';

const card = { lesson: 1, index: 1, ja: 'わたし', idn: 'saya', jaVariants: ['わたし'], idVariants: ['saya'] };

function settingsWith(over: Partial<Settings>): () => Pick<Settings, 'sound' | 'audio'> {
  const value = { sound: DEFAULT_SETTINGS.sound, audio: DEFAULT_SETTINGS.audio, ...over };
  return () => value;
}

function fakeAudio(opts: {
  settings?: Partial<Settings>;
  dataDir?: string | null;
  cacheDir: string;
  programs?: string[];
  exitCode?: number;
}) {
  const calls: audio.Command[] = [];
  const service = new AudioService({
    platform: 'linux',
    dataDir: opts.dataDir ?? null,
    cacheDir: opts.cacheDir,
    settings: settingsWith(opts.settings ?? {}),
    env: {},
    hasProgram: (cmd) => (opts.programs ?? ['paplay', 'espeak-ng', 'espeak']).includes(cmd),
    spawnProcess: (c, onExit) => {
      calls.push(c);
      onExit(opts.exitCode ?? 0);
    },
  });
  return { service, calls };
}

test('parseQuizArgs: --due mengaktifkan mode jatuh tempo; --weak dan --due ditolak bersama', () => {
  const settings = { ...DEFAULT_SETTINGS };
  assert.equal(parseQuizArgs(['--due'], settings, [1]).due, true);
  assert.equal(parseQuizArgs([], settings, [1]).due, false);
  assert.throws(() => parseQuizArgs(['--weak', '--due'], settings, [1]), UsageError);
});

test('AudioService: efek suara dibuat sekali sebagai WAV di cache lalu diputar', () => {
  const dir = mkdtempSync(join(tmpdir(), 'japanize-audio-'));
  try {
    const { service, calls } = fakeAudio({ cacheDir: dir, programs: ['paplay'] });
    service.playSfx('correct');
    const file = join(dir, 'sfx', 'sfx-correct.wav');
    assert.ok(existsSync(file));
    assert.equal(readFileSync(file).subarray(0, 4).toString(), 'RIFF');
    assert.equal(calls.length, 1);
    assert.equal(calls[0].cmd, 'paplay');
    assert.deepEqual(calls[0].args, [file]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('AudioService: sound/audio mati, atau JAPANIZE_AUDIO=off, tidak memutar apa pun', () => {
  const dir = mkdtempSync(join(tmpdir(), 'japanize-audio-'));
  try {
    const off = fakeAudio({ cacheDir: dir, settings: { sound: false, audio: false } });
    off.service.playSfx('wrong');
    off.service.speak(card);
    assert.equal(off.calls.length, 0);

    const killed = new AudioService({
      platform: 'linux',
      dataDir: null,
      cacheDir: dir,
      settings: settingsWith({}),
      env: { JAPANIZE_AUDIO: 'off' },
      hasProgram: () => true,
      spawnProcess: () => assert.fail('tidak boleh memutar'),
    });
    killed.playSfx('navigate');
    killed.speak(card);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('AudioService.speak: rekaman manusia dipakai lebih dulu, tanpa TTS', () => {
  const dataDir = mkdtempSync(join(tmpdir(), 'japanize-data-'));
  const dir = mkdtempSync(join(tmpdir(), 'japanize-audio-'));
  try {
    mkdirSync(join(dataDir, 'audio'));
    writeFileSync(join(dataDir, 'audio', 'わたし.mp3'), 'x');
    const { service, calls } = fakeAudio({ cacheDir: dir, dataDir, programs: ['paplay', 'espeak-ng'] });
    service.speak(card);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].cmd, 'paplay');
    assert.deepEqual(calls[0].args, [join(dataDir, 'audio', 'わたし.mp3')]);
  } finally {
    rmSync(dataDir, { recursive: true, force: true });
    rmSync(dir, { recursive: true, force: true });
  }
});

test('AudioService.speak: TTS Linux mencoba espeak-ng lalu espeak sebagai cadangan', () => {
  const dir = mkdtempSync(join(tmpdir(), 'japanize-audio-'));
  try {
    const { service, calls } = fakeAudio({ cacheDir: dir, programs: ['espeak-ng', 'espeak'], exitCode: 1 });
    service.speak(card);
    assert.deepEqual(
      calls.map((c) => c.cmd),
      ['espeak-ng', 'espeak'],
    );
    assert.ok(
      calls.every((c) => c.args.includes('わたし')),
      'teks TTS Linux dikirim sebagai argumen',
    );
    assert.ok(existsSync(join(dir, 'tts')));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('AudioService.speak: audio-map.json mengalahkan konvensi nama (rekaman Minna no Nihongo)', () => {
  const dataDir = mkdtempSync(join(tmpdir(), 'japanize-data-'));
  const dir = mkdtempSync(join(tmpdir(), 'japanize-audio-'));
  try {
    mkdirSync(join(dataDir, 'audio'));
    writeFileSync(join(dataDir, 'audio', 'minna_shokyu_1_001.mp3'), 'x');
    writeFileSync(join(dataDir, 'audio', 'わたし.mp3'), 'x');
    writeFileSync(join(dataDir, 'audio', 'audio-map.json'), JSON.stringify({ わたし: 'minna_shokyu_1_001.mp3' }));
    const { service, calls } = fakeAudio({ cacheDir: dir, dataDir, programs: ['paplay'] });
    service.speak(card);
    assert.deepEqual(
      calls.map((c) => c.args[0]),
      [join(dataDir, 'audio', 'minna_shokyu_1_001.mp3')],
    );
  } finally {
    rmSync(dataDir, { recursive: true, force: true });
    rmSync(dir, { recursive: true, force: true });
  }
});
