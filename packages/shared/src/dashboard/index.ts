/**
 * Utilitas dashboard yang dipakai lintas paket (CLI dan web adapter).
 * Fungsi-fungsi ini murni tanpa dependensi database atau runtime spesifik.
 */

import { lessonProgress, weakness, wrongCount } from '@japanize/core';
import { type Card, cardKey, type WordStat } from '../types/index.js';

/** Label untuk deck: 'All lessons' atau 'Lesson N' */
export const deckLabel = (lessons: string) => (lessons === 'all' ? 'All lessons' : `Lesson ${lessons}`);

/**
 * Menghitung statistik deck dari kartu dan statistik kata.
 * Mengembalikan array deck dengan id, label, cards, started, mastered, answers, correct.
 */
export function computeDeckStats(cards: readonly Card[], statsByKey: Map<string, WordStat>) {
  return lessonProgress(cards, (key: string) => statsByKey.get(key)).map((l) => ({
    id: String(l.lesson),
    label: deckLabel(String(l.lesson)),
    cards: l.words,
    started: l.started,
    mastered: l.mastered,
    answers: l.answers,
    correct: Math.round((l.accuracy * l.answers) / 100),
  }));
}

/**
 * Menghitung item-item yang lemah (banyak salah) dari kartu dan statistik kata.
 * Mengembalikan array yang diurutkan dari yang paling lemah, dipotong sesuai limit.
 */
export function computeWeakItems(cards: readonly Card[], statsByKey: Map<string, WordStat>, limit: number) {
  return cards
    .flatMap((card) => {
      const s = statsByKey.get(cardKey(card));
      return s && wrongCount(s) > 0 ? [{ card, s }] : [];
    })
    .sort((a, b) => weakness(b.s) - weakness(a.s))
    .slice(0, limit)
    .map(({ card, s }) => ({ label: card.ja, hint: card.idn, seen: s.seen, correct: s.correct }));
}

/**
 * Helper untuk mengakumulasi aktivitas harian ke dalam Map.
 * Dipakai untuk menghitung aktivitas per hari dari jawaban dan attempt grammar.
 */
export function accumulateDailyActivity(
  days: Map<string, { date: string; track: string; answers: number; correct: number; seconds: number }>,
  date: string,
  track: string,
  ok: boolean,
  seconds: number,
) {
  const key = `${date}|${track}`;
  const day = days.get(key) ?? { date, track, answers: 0, correct: 0, seconds: 0 };
  days.set(key, day);
  day.answers += 1;
  day.correct += ok ? 1 : 0;
  day.seconds += seconds;
}
