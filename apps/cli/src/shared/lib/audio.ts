/**
 * Pemutaran audio CLI (P3.1 pelafalan, P3.2 efek suara). Menjalankan perintah dari @japanize/core
 * lewat OS audio player: tanpa shell, teks TTS hanya lewat variabel lingkungan, dan tidak pernah
 * memblokir UI. Bila program audio tidak ada, pemutaran dilewati diam-diam — audio hanya tambahan.
 *
 * Nonaktif bila env JAPANIZE_AUDIO=off (dipakai tes), atau pengaturan `sound` / `audio` dimatikan.
 * Pengaturan dibaca tiap kali dipakai, jadi perubahan lewat /set langsung berlaku.
 */
import { type ChildProcess, spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { audio, sfx } from '@japanize/core';
import { type DB, loadSettings } from '@japanize/database';
import type { Card, Settings } from '@japanize/shared';

export const ENV_AUDIO = 'JAPANIZE_AUDIO';

export interface AudioOptions {
  platform: string;
  /** folder data kosakata; rekaman manusia ada di <dataDir>/audio/ */
  dataDir: string | null;
  /** folder cache: sfx/ dan tts/ */
  cacheDir: string;
  settings: () => Pick<Settings, 'sound' | 'audio'>;
  env?: NodeJS.ProcessEnv;
  /** injeksi untuk tes: apakah program ada di PATH */
  hasProgram?: (cmd: string) => boolean;
  /** injeksi untuk tes: jalankan perintah; onExit dipanggil dengan kode keluar (-1 bila gagal dijalankan) */
  spawnProcess?: (c: audio.Command, onExit: (code: number) => void) => void;
}

/** Isi `audio-map.json`; berkas tidak ada atau rusak dianggap peta kosong. */
export function readAudioMap(audioDir: string): Record<string, string> {
  const file = join(audioDir, 'audio-map.json');
  if (!existsSync(file)) return {};
  try {
    const value: unknown = JSON.parse(readFileSync(file, 'utf-8'));
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return Object.fromEntries(Object.entries(value).filter((e): e is [string, string] => typeof e[1] === 'string'));
    }
  } catch {
    // peta rusak: abaikan, pakai konvensi nama
  }
  return {};
}

export function defaultHasProgram(cmd: string): boolean {
  const probe = process.platform === 'win32' ? 'where' : 'which';
  return spawnSync(probe, [cmd], { stdio: 'ignore' }).status === 0;
}

function defaultSpawn(c: audio.Command, onExit: (code: number) => void): void {
  let child: ChildProcess;
  try {
    child = spawn(c.cmd, [...c.args], {
      stdio: 'ignore',
      detached: process.platform !== 'win32',
      windowsHide: true,
      env: { ...process.env, ...c.env },
    });
  } catch {
    onExit(-1);
    return;
  }
  child.on('error', () => onExit(-1));
  child.on('close', (code) => onExit(code ?? -1));
  if (process.platform !== 'win32') child.unref();
}

export class AudioService {
  private readonly programs = new Map<string, boolean>();
  private readonly pending = new Set<string>();
  private readonly platform: audio.AudioPlatform;

  constructor(private readonly opts: AudioOptions) {
    this.platform = audio.toPlatform(opts.platform);
  }

  /** false bila dimatikan lewat env (tes) — tidak ada proses yang dijalankan sama sekali. */
  get available(): boolean {
    return (this.opts.env ?? process.env)[ENV_AUDIO] !== 'off';
  }

  /** Efek suara (P3.2): benar, salah, atau pindah layar. Dibuat sekali lalu di-cache sebagai WAV. */
  playSfx(name: sfx.SoundName): void {
    if (!this.available || !this.opts.settings().sound) return;
    const dir = join(this.opts.cacheDir, 'sfx');
    const file = join(dir, sfx.soundFileName(name));
    if (!existsSync(file)) {
      mkdirSync(dir, { recursive: true });
      writeFileSync(file, sfx.renderSound(name));
    }
    this.play(audio.playCandidates(this.platform, file));
  }

  /** Lafalkan kata Jepang kartu (P3.1): rekaman manusia dulu, lalu TTS OS yang di-cache. */
  speak(card: Card): void {
    if (!this.available || !this.opts.settings().audio) return;
    const text = card.ja;

    const recorded = this.findRecorded(text);
    if (recorded) {
      this.play(audio.playCandidates(this.platform, recorded));
      return;
    }

    const dir = join(this.opts.cacheDir, 'tts');
    const file = join(dir, audio.ttsCacheName(text, this.platform));
    if (existsSync(file)) {
      this.play(audio.playCandidates(this.platform, file));
      return;
    }
    if (this.pending.has(file)) return;

    const candidates = audio.ttsCandidates(this.platform, text, file).filter((c) => this.hasProgram(c.cmd));
    if (candidates.length === 0) return;
    mkdirSync(dir, { recursive: true });
    this.pending.add(file);
    this.runFirstOk(candidates, (ok) => {
      this.pending.delete(file);
      if (ok && existsSync(file)) this.play(audio.playCandidates(this.platform, file));
    });
  }

  /**
   * Rekaman manusia: peta eksplisit `audio/audio-map.json` lebih dulu (teks Jepang -> nama berkas),
   * lalu konvensi nama `audio/<teks>.<ext>`.
   */
  private findRecorded(text: string): string | null {
    if (!this.opts.dataDir) return null;
    const audioDir = join(this.opts.dataDir, 'audio');
    const mapped = readAudioMap(audioDir)[text];
    if (mapped) {
      const path = join(audioDir, mapped);
      if (existsSync(path)) return path;
    }
    for (const name of audio.recordedFileNames(text)) {
      const path = join(audioDir, name);
      if (existsSync(path)) return path;
    }
    return null;
  }

  private hasProgram(cmd: string): boolean {
    const cached = this.programs.get(cmd);
    if (cached !== undefined) return cached;
    const found = (this.opts.hasProgram ?? defaultHasProgram)(cmd);
    this.programs.set(cmd, found);
    return found;
  }

  /** Fire-and-forget: mulai pemutaran pertama yang tersedia. */
  private play(candidates: readonly audio.Command[]): void {
    const first = candidates.find((c) => this.hasProgram(c.cmd));
    if (!first) return;
    (this.opts.spawnProcess ?? defaultSpawn)(first, () => {});
  }

  /** Coba perintah berurutan sampai satu keluar dengan kode 0. */
  private runFirstOk(candidates: readonly audio.Command[], done: (ok: boolean) => void): void {
    const [head, ...rest] = candidates;
    if (!head) {
      done(false);
      return;
    }
    (this.opts.spawnProcess ?? defaultSpawn)(head, (code) => {
      if (code === 0) done(true);
      else this.runFirstOk(rest, done);
    });
  }
}

/** Layanan audio untuk satu sesi CLI, membaca pengaturan dari database yang sedang terbuka. */
export function createAudioService(db: DB, dataDir: string | null, home: string): AudioService {
  return new AudioService({
    platform: process.platform,
    dataDir,
    cacheDir: join(home, 'cache'),
    settings: () => loadSettings(db),
  });
}
