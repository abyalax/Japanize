/**
 * Arti kata dalam bahasa antarmuka (locale). Dipakai quiz dan pencarian supaya
 * "arti" selalu mengikuti locale yang sedang aktif.
 */
import type { Card, Locale } from '@japanize/shared';
import { canonId } from '@japanize/shared';

export interface Meaning {
  /** arti utama untuk ditampilkan */
  text: string;
  /** semua bentuk arti yang diterima */
  variants: readonly string[];
}

/**
 * Arti kartu untuk `locale`. Locale `en` memakai kolom `en` bila sudah diisi; kartu yang belum
 * punya arti Inggris jatuh ke arti Indonesia agar tetap bisa dipelajari.
 */
export function meaningOf(card: Card, locale: Locale): Meaning {
  if (locale === 'en' && card.en) {
    const variants = card.enVariants && card.enVariants.length > 0 ? card.enVariants : [card.en];
    return { text: card.en, variants };
  }
  return { text: card.idn, variants: card.idVariants };
}

const ENGLISH_ARTICLES: ReadonlySet<string> = new Set(['a', 'an', 'the']);

/**
 * Bentuk kanonik jawaban Inggris: huruf kecil, tanpa tanda baca, dan artikel awal (a/an/the) dibuang
 * supaya "the cat" dan "cat" dianggap sama. Kata tunggal yang kebetulan artikel tidak dibuang.
 */
export function canonEn(text: string): string {
  const words = canonId(text).split(' ').filter(Boolean);
  while (words.length > 1 && ENGLISH_ARTICLES.has(words[0])) words.shift();
  return words.join(' ');
}

/** Fungsi kanonikalisasi untuk arti dalam `locale`. */
export function canonMeaning(locale: Locale): (text: string) => string {
  return locale === 'en' ? canonEn : canonId;
}
