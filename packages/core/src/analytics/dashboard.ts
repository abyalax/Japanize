/**
 * Data untuk dashboard lanjutan (P3.4): progres per pelajaran (P3.4.1) dan ringkasan mingguan
 * (P3.4.2). Murni: menerima data yang sudah dimuat, tidak membaca database.
 */
import type { Card, Verdict, WordStat } from '@japanize/shared';
import { cardKey } from '@japanize/shared';

/** Kata dianggap "dikuasai" bila sudah dijawab minimal MASTERED_MIN_SEEN kali dengan akurasi ≥ MASTERED_MIN_ACCURACY. */
export const MASTERED_MIN_SEEN = 3;
export const MASTERED_MIN_ACCURACY = 0.8;

export function isMastered(stat: WordStat | undefined): boolean {
  if (!stat || stat.seen < MASTERED_MIN_SEEN) return false;
  return stat.correct / stat.seen >= MASTERED_MIN_ACCURACY;
}

export interface LessonProgress {
  lesson: number;
  /** jumlah kata di pelajaran */
  words: number;
  /** kata yang sudah pernah dijawab */
  started: number;
  mastered: number;
  /** total jawaban untuk pelajaran ini */
  answers: number;
  /** 0..100; 0 bila belum ada jawaban */
  accuracy: number;
}

/** Progres per pelajaran, diurutkan naik. `statOf` mengembalikan statistik kata (atau undefined). */
export function lessonProgress(cards: readonly Card[], statOf: (key: string) => WordStat | undefined): LessonProgress[] {
  const rows = new Map<number, { words: number; started: number; mastered: number; answers: number; correct: number }>();
  for (const card of cards) {
    const row = rows.get(card.lesson) ?? { words: 0, started: 0, mastered: 0, answers: 0, correct: 0 };
    const stat = statOf(cardKey(card));
    row.words += 1;
    if (stat && stat.seen > 0) {
      row.started += 1;
      row.answers += stat.seen;
      row.correct += stat.correct;
    }
    if (isMastered(stat)) row.mastered += 1;
    rows.set(card.lesson, row);
  }
  return [...rows.entries()]
    .sort(([a], [b]) => a - b)
    .map(([lesson, r]) => ({
      lesson,
      words: r.words,
      started: r.started,
      mastered: r.mastered,
      answers: r.answers,
      accuracy: r.answers ? (r.correct / r.answers) * 100 : 0,
    }));
}

export interface AnswerPoint {
  verdict: Verdict;
  points: number;
  answeredAt: string;
}

export interface DayBucket {
  /** tanggal lokal "YYYY-MM-DD" */
  date: string;
  answers: number;
  correct: number;
  points: number;
  /** 0..100; 0 bila tidak ada jawaban */
  accuracy: number;
}

export interface WeeklySummary {
  /** hari lama dulu, hari ini terakhir */
  days: DayBucket[];
  answers: number;
  correct: number;
  points: number;
  accuracy: number;
  /** hari dengan minimal satu jawaban */
  activeDays: number;
}

/**
 * Ringkasan `days` hari terakhir, termasuk hari ini.
 * `tzOffsetMinutes` memakai konvensi Date.getTimezoneOffset() (WIB = -420), supaya pengelompokan per
 * hari mengikuti zona waktu pengguna, bukan UTC.
 */
export function weeklySummary(
  answers: readonly AnswerPoint[],
  now: Date = new Date(),
  days = 7,
  tzOffsetMinutes = 0,
): WeeklySummary {
  const local = (t: number) => new Date(t - tzOffsetMinutes * 60_000).toISOString().slice(0, 10);
  const today = local(now.getTime());
  const keys: string[] = [];
  const base = Date.parse(`${today}T00:00:00Z`);
  for (let i = days - 1; i >= 0; i--) keys.push(new Date(base - i * 86_400_000).toISOString().slice(0, 10));

  const buckets = new Map<string, { answers: number; correct: number; points: number }>(
    keys.map((k) => [k, { answers: 0, correct: 0, points: 0 }]),
  );
  for (const a of answers) {
    const t = Date.parse(a.answeredAt);
    if (Number.isNaN(t)) continue;
    const bucket = buckets.get(local(t));
    if (!bucket) continue;
    bucket.answers += 1;
    if (a.verdict === 'correct' || a.verdict === 'close') bucket.correct += 1;
    bucket.points += a.points;
  }

  const rows: DayBucket[] = keys.map((date) => {
    const b = buckets.get(date) ?? { answers: 0, correct: 0, points: 0 };
    return {
      date,
      answers: b.answers,
      correct: b.correct,
      points: b.points,
      accuracy: b.answers ? (b.correct / b.answers) * 100 : 0,
    };
  });

  const total = rows.reduce(
    (acc, r) => ({ answers: acc.answers + r.answers, correct: acc.correct + r.correct, points: acc.points + r.points }),
    { answers: 0, correct: 0, points: 0 },
  );
  return {
    days: rows,
    answers: total.answers,
    correct: total.correct,
    points: total.points,
    accuracy: total.answers ? (total.correct / total.answers) * 100 : 0,
    activeDays: rows.filter((r) => r.answers > 0).length,
  };
}
