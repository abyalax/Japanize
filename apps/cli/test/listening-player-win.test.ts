/**
 * Fallback Windows tanpa ffmpeg: ListeningPlayer harus memakai PowerShell (SoundPlayer untuk WAV,
 * MediaPlayer untuk mp3/m4a/ogg) dan tidak pernah memanggil ffplay bila tidak terpasang.
 */
// jscpd:ignore-start
import assert from 'node:assert/strict';
import type { ChildProcess } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import type { audio } from '@japanize/core';
import { ListeningPlayer, NO_PLAYER } from '../src/shared/lib/listeningPlayer.js';

// jscpd:ignore-end

type FakeChild = EventEmitter & { killed: boolean; kill: () => boolean };

function setup(file: string, programs: readonly string[]) {
  const dir = mkdtempSync(join(tmpdir(), 'listening-win-'));
  writeFileSync(join(dir, file), '');
  const spawned: audio.Command[] = [];
  const children: FakeChild[] = [];
  const log: string[] = [];
  const player = new ListeningPlayer({
    dir,
    env: {},
    platform: 'win32',
    hasProgram: (cmd) => programs.includes(cmd),
    spawnProcess: (c) => {
      spawned.push(c);
      const child = Object.assign(new EventEmitter(), {
        killed: false,
        kill() {
          child.killed = true;
          return true;
        },
      }) as FakeChild;
      children.push(child);
      return child as unknown as ChildProcess;
    },
  });
  const play = () =>
    player.play({ id: 't', book: 1, number: 1, file }, { onEnded: () => log.push('ended'), onError: (m) => log.push(m) });
  return { player, spawned, children, log, play };
}

test('win32 tanpa ffplay: mp3 lewat MediaPlayer, bukan ffplay', () => {
  const { spawned, play } = setup('a.mp3', ['powershell']);
  play();
  assert.equal(spawned.length, 1);
  assert.equal(spawned[0].cmd, 'powershell');
  assert.ok(spawned[0].args.join(' ').includes('PresentationCore'));
  assert.ok(!spawned[0].args.join(' ').includes('SoundPlayer'));
  assert.equal(spawned[0].env?.JAPANIZE_PLAY_FILE?.endsWith('a.mp3'), true);
});

test('win32 tanpa ffplay: wav lewat SoundPlayer', () => {
  const { spawned, play } = setup('a.wav', ['powershell']);
  play();
  assert.equal(spawned[0].cmd, 'powershell');
  assert.ok(spawned[0].args.join(' ').includes('SoundPlayer'));
});

test('win32 dengan ffplay: ffplay dicoba dulu', () => {
  const { spawned, play } = setup('a.mp3', ['ffplay', 'powershell']);
  play();
  assert.equal(spawned[0].cmd, 'ffplay');
});

test('win32: path file tidak masuk baris perintah (hanya env)', () => {
  const { spawned, play } = setup('a.mp3', ['powershell']);
  play();
  assert.ok(!spawned[0].args.some((a) => a.includes('a.mp3')));
});

test('win32: MediaPlayer gagal (exit 1) melapor error, tidak dianggap selesai', () => {
  const { children, log, play } = setup('a.mp3', ['powershell']);
  play();
  children[0].emit('close', 1);
  assert.deepEqual(log, ['Audio gagal diputar oleh semua program pemutar.']);
});

test('win32: powershell tidak ada di PATH melapor pesan pemutar tidak tersedia', () => {
  const { spawned, log, play } = setup('a.mp3', []);
  play();
  assert.equal(spawned.length, 0);
  assert.deepEqual(log, [NO_PLAYER]);
});

test('win32: trek selesai normal memicu ended', () => {
  const { children, log, play } = setup('a.mp3', ['powershell']);
  play();
  children[0].emit('close', 0);
  assert.deepEqual(log, ['ended']);
});
