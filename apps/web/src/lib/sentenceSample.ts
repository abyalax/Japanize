import {
  type GeneratedSentence,
  GenerationError,
  generateSentence,
  type KosakataEntry,
  type PolaEntry,
} from '@japanize/sentences';

/** Acak deterministik (Park-Miller): contoh tidak berubah tiap kali halaman dibuka. */
function seeded(seed: number): () => number {
  let state = (seed * 7919 + 1) % 2147483647;
  const next = () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
  next();
  return next;
}

/** Satu contoh kalimat dari pola; null bila kosakatanya belum cukup untuk varian mana pun. */
export function sampleSentence(pola: PolaEntry, kosakata: KosakataEntry[]): GeneratedSentence | null {
  for (const variant of Object.keys(pola.variants)) {
    try {
      return generateSentence(pola, kosakata, { variant, rng: seeded(pola.id) });
    } catch (error) {
      if (!(error instanceof GenerationError)) throw error;
    }
  }
  return null;
}
