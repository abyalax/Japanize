/**
 * Statistik per kata (P1.5 Progress tracking) + penjadwalan SRS (P3.5).
 * Port dari kosakata/core/stats.py: Stats.record(), Stats.weakness(), Stats.weak_cards().
 *
 * Bentuk data memakai `WordStat` dari @japanize/shared; jumlah salah = seen - correct.
 * Setiap jawaban sekaligus memperbarui jadwal SRS (ease, interval, reps, dueAt) lewat srs/.
 * Persistensi ke SQLite ada di @japanize/database (statsRepository) — modul ini murni in-memory.
 */
import type { Card, Verdict, WordStat } from '@japanize/shared';
import { cardKey } from '@japanize/shared';
import { dueStats, INITIAL_EASE, review } from '../srs/index.js';

export function newWordStat(key: string): WordStat {
  return { cardKey: key, seen: 0, correct: 0, lastSeenAt: null, dueAt: null, ease: INITIAL_EASE, intervalDays: 0, reps: 0 };
}

/**
 * Terapkan satu jawaban ke statistik + jadwal SRS. `correct` dan `close` dihitung benar (sama
 * dengan isOk di quiz). Tidak mengubah objek asal.
 */
export function applyAnswer(stat: WordStat, verdict: Verdict, hints = 0, at: Date = new Date()): WordStat {
  const ok = verdict === 'correct' || verdict === 'close';
  const next = review({ ease: stat.ease, intervalDays: stat.intervalDays, reps: stat.reps }, verdict, at, hints);
  return {
    ...stat,
    seen: stat.seen + 1,
    correct: stat.correct + (ok ? 1 : 0),
    lastSeenAt: at.toISOString(),
    dueAt: next.dueAt,
    ease: next.state.ease,
    intervalDays: next.state.intervalDays,
    reps: next.state.reps,
  };
}

/** Versi boolean (benar/salah) dari applyAnswer: dipakai bila verdict detail tidak tersedia. */
export function recordAnswer(stat: WordStat, ok: boolean, at: Date = new Date()): WordStat {
  return applyAnswer(stat, ok ? 'correct' : 'wrong', 0, at);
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
 * Statistik seluruh kata dalam memori. Dipakai QuizRun (recordVerdict), quiz --weak (weakCards),
 * dan quiz --due (dueCards). Baris yang berubah dilacak (dirty) supaya hanya itu yang ditulis ulang.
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

  /** Catat jawaban benar/salah tanpa detail (hint 0). */
  record(key: string, ok: boolean, at: Date = new Date()): void {
    this.recordVerdict(key, ok ? 'correct' : 'wrong', 0, at);
  }

  /** Catat verdict lengkap: statistik + jadwal SRS. `hints` menurunkan kualitas jawaban benar. */
  recordVerdict(key: string, verdict: Verdict, hints = 0, at: Date = new Date()): void {
    const current = this.stats.get(key) ?? newWordStat(key);
    this.stats.set(key, applyAnswer(current, verdict, hints, at));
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

  /**
   * Kartu yang sudah jatuh tempo (SRS) pada `now`, paling terlambat dulu. Kata yang belum pernah
   * dijawab tidak ikut: kata baru dikenalkan lewat quiz biasa.
   */
  dueCards(cards: Iterable<Card>, limit = Number.POSITIVE_INFINITY, now: Date = new Date()): Card[] {
    const byKey = new Map<string, Card>();
    for (const card of cards) byKey.set(cardKey(card), card);
    const stats = [...byKey.keys()].flatMap((k) => {
      const stat = this.stats.get(k);
      return stat ? [stat] : [];
    });
    return dueStats(stats, now)
      .slice(0, limit)
      .flatMap((s) => {
        const card = byKey.get(s.cardKey);
        return card ? [card] : [];
      });
  }

  /** Jumlah kata yang jatuh tempo pada `now` dari daftar kartu. */
  dueCount(cards: Iterable<Card>, now: Date = new Date()): number {
    return this.dueCards(cards, Number.POSITIVE_INFINITY, now).length;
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

export * from './dashboard.js';
export * from './grammar.js';
