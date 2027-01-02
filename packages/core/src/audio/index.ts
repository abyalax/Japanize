/**
 * Pelafalan kata (P3.1): memilih sumber audio dan menyusun perintah untuk OS audio player.
 *
 * Murni: modul ini hanya MENYUSUN perintah (program + argumen + env), tidak menjalankan apa pun.
 * Eksekusi (spawn, cache, deteksi program) ada di apps/cli/src/lib/audio.ts.
 *
 * Sumber audio, berurutan:
 *  1. Rekaman di `<dataDir>/audio/<teks Jepang>.{mp3,wav,ogg,m4a}` (nama berkas = teks Jepang tanpa spasi).
 *  2. TTS sistem operasi (macOS `say`, Linux `espeak-ng`/`espeak`, Windows SAPI), hasilnya di-cache.
 */

export interface Command {
  cmd: string;
  args: readonly string[];
  /** variabel lingkungan tambahan; dipakai agar teks tidak pernah masuk ke baris perintah shell */
  env?: Readonly<Record<string, string>>;
}

export type AudioPlatform = 'darwin' | 'linux' | 'win32' | 'other';

export function toPlatform(raw: string): AudioPlatform {
  return raw === 'darwin' || raw === 'linux' || raw === 'win32' ? raw : 'other';
}

export const RECORDED_EXTENSIONS: readonly string[] = ['mp3', 'wav', 'ogg', 'm4a'];

/** Nama berkas aman untuk teks Jepang: spasi dibuang, karakter terlarang di filesystem diganti "_". */
export function safeFileStem(text: string): string {
  const forbidden = '\\/:*?"<>|';
  return [...text.replace(/\s+/g, '')].map((ch) => (ch.charCodeAt(0) < 32 || forbidden.includes(ch) ? '_' : ch)).join('');
}

/** Nama berkas rekaman untuk satu teks, berurutan menurut prioritas ekstensi (CLI menggabungkannya dengan folder audio). */
export function recordedFileNames(text: string): string[] {
  const stem = safeFileStem(text);
  return RECORDED_EXTENSIONS.map((ext) => `${stem}.${ext}`);
}

/** FNV-1a 32-bit: hash stabil untuk nama berkas cache TTS. */
export function stableHash(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** Ekstensi berkas hasil TTS untuk platform ini. */
export function ttsExtension(platform: AudioPlatform): string {
  return platform === 'darwin' ? 'aiff' : 'wav';
}

/** Nama berkas cache TTS untuk teks tertentu. */
export function ttsCacheName(text: string, platform: AudioPlatform): string {
  return `${stableHash(text)}.${ttsExtension(platform)}`;
}

// Skrip PowerShell: teks dan path lewat env, bukan argumen, supaya tidak ada injeksi.
const PS_TTS = [
  'Add-Type -AssemblyName System.Speech;',
  '$s = New-Object System.Speech.Synthesis.SpeechSynthesizer;',
  'try { $s.SelectVoiceByHints([System.Speech.Synthesis.VoiceGender]::NotSet, [System.Speech.Synthesis.VoiceAge]::NotSet, 0, [System.Globalization.CultureInfo]::GetCultureInfo("ja-JP")) } catch {}',
  '$s.SetOutputToWaveFile($env:JAPANIZE_TTS_OUT);',
  '$s.Speak($env:JAPANIZE_TTS_TEXT);',
  '$s.Dispose();',
].join(' ');

const PS_PLAY = '(New-Object System.Media.SoundPlayer $env:JAPANIZE_PLAY_FILE).PlaySync();';

/** Kandidat perintah TTS (dicoba berurutan; yang pertama tersedia dipakai). */
export function ttsCandidates(platform: AudioPlatform, text: string, outFile: string): Command[] {
  switch (platform) {
    case 'darwin':
      return [
        { cmd: 'say', args: ['-v', 'Kyoko', '-o', outFile, text] },
        { cmd: 'say', args: ['-o', outFile, text] },
      ];
    case 'linux':
      return ['espeak-ng', 'espeak'].map((cmd) => ({ cmd, args: ['-v', 'ja', '-w', outFile, text] }));
    case 'win32':
      return [
        {
          cmd: 'powershell',
          args: ['-NoProfile', '-NonInteractive', '-Command', PS_TTS],
          env: { JAPANIZE_TTS_OUT: outFile, JAPANIZE_TTS_TEXT: text },
        },
      ];
    default:
      return [];
  }
}

// SoundPlayer hanya bisa WAV; format lain lewat MediaPlayer (WPF), proses hidup selama audio berjalan.
const PS_PLAY_MEDIA = [
  'Add-Type -AssemblyName PresentationCore;',
  '$p = New-Object System.Windows.Media.MediaPlayer;',
  '$p.Open([Uri]$env:JAPANIZE_PLAY_FILE);',
  '$i = 0; while (-not $p.NaturalDuration.HasTimeSpan -and $i -lt 100) { Start-Sleep -Milliseconds 50; $i++ }',
  'if (-not $p.NaturalDuration.HasTimeSpan) { exit 1 }',
  '$p.Play(); Start-Sleep -Milliseconds $p.NaturalDuration.TimeSpan.TotalMilliseconds; $p.Close();',
].join(' ');

/** Kandidat perintah pemutaran berkas audio (dicoba berurutan). */
export function playCandidates(platform: AudioPlatform, file: string): Command[] {
  const isWav = file.toLowerCase().endsWith('.wav');
  const generic: Command[] = [{ cmd: 'ffplay', args: ['-nodisp', '-autoexit', '-loglevel', 'quiet', '-hide_banner', file] }];
  switch (platform) {
    case 'darwin':
      return [{ cmd: 'afplay', args: [file] }, ...generic];
    case 'linux':
      return [
        { cmd: 'paplay', args: [file] },
        { cmd: 'mpv', args: ['--no-video', '--really-quiet', file] },
        ...(isWav ? [{ cmd: 'aplay', args: ['-q', file] }] : []),
        ...generic,
      ];
    case 'win32':
      return [
        ...generic,
        ...(isWav
          ? [
              {
                cmd: 'powershell',
                args: ['-NoProfile', '-NonInteractive', '-Command', PS_PLAY],
                env: { JAPANIZE_PLAY_FILE: file },
              },
            ]
          : [
              {
                cmd: 'powershell',
                args: ['-NoProfile', '-NonInteractive', '-Command', PS_PLAY_MEDIA],
                env: { JAPANIZE_PLAY_FILE: file },
              },
            ]),
      ];
    default:
      return generic;
  }
}
