import { sfx } from '@japanize/core';

const cache = new Map<sfx.SoundName, string>();

/** Nada yang sama dengan CLI. Browser yang menolak memutar suara diabaikan. */
export function playSound(name: sfx.SoundName): void {
  try {
    let url = cache.get(name);
    if (!url) {
      url = URL.createObjectURL(new Blob([new Uint8Array(sfx.renderSound(name))], { type: 'audio/wav' }));
      cache.set(name, url);
    }
    void Promise.resolve(new Audio(url).play()).catch(() => {});
  } catch {
    // tanpa dukungan audio: latihan tetap jalan tanpa suara
  }
}
