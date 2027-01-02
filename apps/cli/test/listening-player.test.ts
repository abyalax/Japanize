// jscpd:ignore-start
import assert from 'node:assert/strict';
import type { ChildProcess } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { ListeningPlayer } from '../src/shared/lib/listeningPlayer.js';

// jscpd:ignore-end

function setup() {
  const dir = mkdtempSync(join(tmpdir(), 'listening-'));
  writeFileSync(join(dir, 'a.mp3'), '');
  const children: (EventEmitter & { killed: boolean })[] = [];
  const player = new ListeningPlayer({
    dir,
    env: {},
    platform: 'linux',
    hasProgram: () => true,
    spawnProcess: () => {
      const child = Object.assign(new EventEmitter(), {
        killed: false,
        kill() {
          child.killed = true;
          return true;
        },
      });
      children.push(child);
      return child as unknown as ChildProcess;
    },
  });
  const log: string[] = [];
  const play = () =>
    player.play(
      { id: 'a', book: 1, number: 1, file: 'a.mp3' },
      { onEnded: () => log.push('ended'), onError: (m) => log.push(m) },
    );
  return { player, children, log, play };
}

test('trek baru mematikan yang lama; yang dihentikan tidak melapor selesai', () => {
  const { player, children, log, play } = setup();
  play();
  play();
  assert.equal(children[0].killed, true);
  children[0].emit('close', 0);
  player.stop();
  children[1].emit('close', 0);
  assert.deepEqual(log, []);
});

test('selesai normal memicu onEnded; pemutar gagal diganti yang berikutnya', () => {
  const { children, log, play } = setup();
  play();
  children[0].emit('close', 1);
  assert.equal(children.length, 2);
  children[1].emit('close', 0);
  assert.deepEqual(log, ['ended']);
});
