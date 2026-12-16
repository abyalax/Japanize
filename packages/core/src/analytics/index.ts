/**
 * Statistik per kata (P1.5 Progress tracking).
 * Port dari kosakata/core/stats.py: Stats.record(), Stats.weakness(), Stats.weak_cards().
 *
 * Bentuk data memakai `WordStat` (seen/correct) dari @japanize/shared; jumlah salah = seen - correct.
 * Persistensi ke SQLite ada di @japanize/database (statsRepository) — modul ini murni in-memory.
 */
import type { Card, WordStat } from '@japanize/shared';
import { cardKey } from '@japanize/shared';

export function newWordStat(key: string): WordStat {
  return { cardKey: key, seen: 0, correct: 0, lastSeenAt: null, dueAt: null };
}

export function recordAnswer(stat: WordStat, ok: boolean, at: Date = new Date()): WordStat {
  return {
    ...stat,
    seen: stat.seen + 1,
    correct: stat.correct + (ok ? 1 : 0),
    lastSeenAt: at.toISOString(),
  };
}

/** Jumlah jawaban salah (termasuk dilewati). */
export function wrongCount(stat: WordStat): number {
  return Math.max(stat.seen - stat.correct, 0);
}

/** 0 = belum pernah salah; makin besar makin lemah. Rumus sama dengan versi Python. */
export function weakness(stat: WordStat | undefined): number {
  if (!stat) return 0;
  const wrong = wrongCount(stat);
  if (wrong === 0) return 0;
  return (wrong + 0.5) / (stat.seen + 1);
}

/** Urutkan dari yang paling lemah; kata yang belum pernah salah ikut di bagian akhir. */
export function weakestFirst(stats: readonly WordStat[]): WordStat[] {
  return [...stats].sort((a, b) => weakness(b) - weakness(a));
}

export interface WeakCard {
  card: Card;
  seen: number;
  wrong: number;
  weakness: number;
}

/**
 * Statistik seluruh kata dalam memori. Dipakai QuizRun (record) dan quiz --weak (weakCards).
 * Baris yang berubah dilacak (dirty) supaya hanya itu yang ditulis ulang ke database.
 */
export class StatsStore {
  private readonly stats = new Map<string, WordStat>();
  private readonly dirty = new Set<string>();

  constructor(initial: Iterable<WordStat> = []) {
    for (const stat of initial) this.stats.set(stat.cardKey, { ...stat });
  }

  get(key: string): WordStat | undefined {
    return this.stats.get(key);
  }

  all(): WordStat[] {
    return [...this.stats.values()];
  }

  record(key: string, ok: boolean, at: Date = new Date()): void {
    const current = this.stats.get(key) ?? newWordStat(key);
    this.stats.set(key, recordAnswer(current, ok, at));
    this.dirty.add(key);
  }

  weakness(key: string): number {
    return weakness(this.stats.get(key));
  }

  /** Kartu dengan weakness > 0, paling lemah dulu (urutan asli dipertahankan bila sama). */
  weakCards(cards: Iterable<Card>, limit = 10): Card[] {
    return [...cards]
      .filter((c) => this.weakness(cardKey(c)) > 0)
      .sort((a, b) => this.weakness(cardKey(b)) - this.weakness(cardKey(a)))
      .slice(0, limit);
  }

  /** Sama seperti weakCards, tetapi lengkap dengan angka (untuk layar statistik). */
  weakList(cards: Iterable<Card>, limit = 10): WeakCard[] {
    return this.weakCards(cards, limit).map((card) => {
      // biome-ignore lint/style/noNonNullAssertion: card is guaranteed to be in stats (filtered by weakCards)
      const stat = this.stats.get(cardKey(card))!;
      return { card, seen: stat.seen, wrong: wrongCount(stat), weakness: weakness(stat) };
    });
  }

  get totalAnswers(): number {
    let n = 0;
    for (const s of this.stats.values()) n += s.seen;
    return n;
  }

  get totalCorrect(): number {
    let n = 0;
    for (const s of this.stats.values()) n += s.correct;
    return n;
  }

  /** Ambil baris yang berubah sejak pemanggilan terakhir (untuk disimpan), lalu kosongkan penanda. */
  drainDirty(): WordStat[] {
    // biome-ignore lint/style/noNonNullAssertion: keys in dirty are guaranteed to be in stats
    const rows = [...this.dirty].map((k) => this.stats.get(k)!).filter(Boolean);
    this.dirty.clear();
    return rows;
  }
}

export * from './grammar.js';
