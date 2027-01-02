/**
 * Manual sound test for Windows without ffmpeg (PowerShell fallback). Not part of `pnpm test`.
 *   pnpm --filter @japanize/cli test:sound
 * Turn the volume up: you should hear a 1 second beep, then about 8 seconds of the first track.
 */
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { defaultHasProgram } from '../src/shared/lib/audio.js';
import { ListeningPlayer } from '../src/shared/lib/listeningPlayer.js';

const skip = process.platform !== 'win32' && 'Windows only';
// ffmpeg is hidden on purpose, even when it is installed
const onlyPowerShell = (cmd: string) => cmd === 'powershell' && defaultHasProgram(cmd);

function beepWav(): Buffer {
  const rate = 8000;
  const data = Buffer.alloc(rate * 2);
  for (let i = 0; i < rate; i++) data.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 440 * i) / rate) * 12000), i * 2);
  const head = Buffer.alloc(44);
  head.write('RIFF', 0);
  head.writeUInt32LE(36 + data.length, 4);
  head.write('WAVEfmt ', 8);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20); // PCM
  head.writeUInt16LE(1, 22); // mono
  head.writeUInt32LE(rate, 24);
  head.writeUInt32LE(rate * 2, 28);
  head.writeUInt16LE(2, 32);
  head.writeUInt16LE(16, 34);
  head.write('data', 36);
  head.writeUInt32LE(data.length, 40);
  return Buffer.concat([head, data]);
}

function start(dir: string, file: string) {
  const log: string[] = [];
  const player = new ListeningPlayer({ dir, env: {}, hasProgram: onlyPowerShell });
  player.play({ id: 'sound', book: 1, number: 1, file }, { onEnded: () => log.push('ended'), onError: (m) => log.push(m) });
  return { player, log };
}

await test('WAV plays through SoundPlayer and reports the end', { skip, timeout: 30_000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'sound-'));
  writeFileSync(join(dir, 'beep.wav'), beepWav());
  const { log } = start(dir, 'beep.wav');
  while (log.length === 0) await sleep(200);
  assert.deepEqual(log, ['ended']);
});

await test('MP3 plays through MediaPlayer and stop() silences it', { skip, timeout: 30_000 }, async () => {
  const dir = fileURLToPath(new URL('../../../notes/Minna no Nihongo 1/Listening/minna_shokyu_1_001', import.meta.url));
  const { player, log } = start(dir, 'minna_shokyu_1_001.mp3');
  // a file that cannot be opened fails within about 5 seconds
  await sleep(8000);
  assert.deepEqual(log, []);
  player.stop();
  await sleep(1000);
  assert.deepEqual(log, []);
});
