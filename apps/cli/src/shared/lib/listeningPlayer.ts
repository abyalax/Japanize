/** Pemutar trek listening yang bisa dihentikan. Maksimal satu proses audio hidup. */
import { type ChildProcess, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { audio } from '@japanize/core';
import type { ListeningAudio } from '@japanize/hooks';
import type { Track } from '@japanize/listening';
import { defaultHasProgram, ENV_AUDIO } from './audio.js';

export const NO_PLAYER = 'Tidak ada program pemutar. Pasang ffmpeg (ffplay) atau mpv.';

export interface ListeningPlayerOptions {
  dir: string;
  platform?: string;
  env?: NodeJS.ProcessEnv;
  hasProgram?: (cmd: string) => boolean;
  spawnProcess?: (c: audio.Command) => ChildProcess;
}

const spawnCommand = (c: audio.Command): ChildProcess =>
  spawn(c.cmd, [...c.args], { stdio: 'ignore', windowsHide: true, env: { ...process.env, ...c.env } });

export class ListeningPlayer implements ListeningAudio {
  private child: ChildProcess | null = null;

  constructor(private readonly opts: ListeningPlayerOptions) {}

  play(track: Track, events: Parameters<ListeningAudio['play']>[1]): void {
    this.stop();
    if ((this.opts.env ?? process.env)[ENV_AUDIO] === 'off') {
      events.onError(`Audio dimatikan (${ENV_AUDIO}=off).`);
      return;
    }
    const file = join(this.opts.dir, track.file);
    if (!existsSync(file)) {
      events.onError(`File tidak ditemukan: ${track.file}`);
      return;
    }
    const has = this.opts.hasProgram ?? defaultHasProgram;
    const platform = audio.toPlatform(this.opts.platform ?? process.platform);
    this.run(
      audio.playCandidates(platform, file).filter((c) => has(c.cmd)),
      events,
      NO_PLAYER,
    );
  }

  /** Proses yang dihentikan tidak lagi melapor: onEnded tidak terpicu. */
  stop(): void {
    const child = this.child;
    this.child = null;
    child?.kill();
  }

  /** Coba pemutar berikutnya bila yang ini gagal (mis. paplay tanpa dukungan mp3). */
  private run(candidates: audio.Command[], events: Parameters<ListeningAudio['play']>[1], failure: string): void {
    const [head, ...rest] = candidates;
    if (!head) {
      events.onError(failure);
      return;
    }
    const child = (this.opts.spawnProcess ?? spawnCommand)(head);
    this.child = child;
    const finish = (ok: boolean) => {
      if (this.child !== child) return;
      this.child = null;
      if (ok) events.onEnded();
      else this.run(rest, events, 'Audio gagal diputar oleh semua program pemutar.');
    };
    child.on('error', () => finish(false));
    child.on('close', (code) => finish(code === 0));
  }
}
