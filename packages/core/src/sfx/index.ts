/**
 * Efek suara (P3.2): sintesis nada sederhana menjadi WAV mono 16-bit. Tidak ada aset biner di repo;
 * file WAV dibuat sekali lalu di-cache dan diputar lewat OS audio player (lihat ../audio).
 */

export type SoundName = 'correct' | 'wrong' | 'navigate';

export const SAMPLE_RATE = 22050;

interface Tone {
  /** frekuensi awal (Hz) */
  freq: number;
  /** frekuensi akhir (Hz) bila ada sapuan (sweep); default = freq */
  to?: number;
  ms: number;
  wave?: 'sine' | 'square';
}

/** Benar: dua nada naik (C6 → G6). Salah: sapuan turun yang berat. Pindah layar: tik pendek. */
export const SOUND_SPECS: Record<SoundName, readonly Tone[]> = {
  correct: [
    { freq: 1046.5, ms: 90 },
    { freq: 1568, ms: 140 },
  ],
  wrong: [{ freq: 220, to: 150, ms: 260, wave: 'square' }],
  navigate: [{ freq: 1320, ms: 35 }],
};

/** Sampel float -1..1 untuk satu efek. Setiap nada punya fade-in/out kecil supaya tidak ada klik. */
export function synthesize(name: SoundName, rate = SAMPLE_RATE): Float32Array {
  const tones = SOUND_SPECS[name];
  const total = tones.reduce((sum, t) => sum + Math.round((t.ms * rate) / 1000), 0);
  const out = new Float32Array(total);
  let offset = 0;
  let phase = 0;
  for (const tone of tones) {
    const n = Math.round((tone.ms * rate) / 1000);
    const end = tone.to ?? tone.freq;
    const fade = Math.max(1, Math.round(0.005 * rate));
    for (let i = 0; i < n; i++) {
      const progress = n > 1 ? i / (n - 1) : 0;
      const freq = tone.freq + (end - tone.freq) * progress;
      phase += (2 * Math.PI * freq) / rate;
      const raw = tone.wave === 'square' ? (Math.sin(phase) >= 0 ? 1 : -1) : Math.sin(phase);
      const envelope = Math.min(1, i / fade, (n - i) / fade);
      out[offset + i] = raw * envelope * 0.3;
    }
    offset += n;
  }
  return out;
}

/** Bungkus sampel float menjadi berkas WAV (RIFF, PCM 16-bit, mono). */
export function encodeWav(samples: Float32Array, rate = SAMPLE_RATE): Uint8Array {
  const dataBytes = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);
  const writeAscii = (at: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(at + i, text.charCodeAt(i));
  };
  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true); // ukuran chunk fmt
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bit depth
  writeAscii(36, 'data');
  view.setUint32(40, dataBytes, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, Math.round(s < 0 ? s * 0x8000 : s * 0x7fff), true);
  }
  return new Uint8Array(buffer);
}

/** WAV siap pakai untuk satu efek. */
export function renderSound(name: SoundName, rate = SAMPLE_RATE): Uint8Array {
  return encodeWav(synthesize(name, rate), rate);
}

export function soundFileName(name: SoundName): string {
  return `sfx-${name}.wav`;
}
