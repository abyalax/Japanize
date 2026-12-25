/**
 * Kana quiz logic, independent of any UI: build the question pool, pick questions, judge answers,
 * and summarize a run. The user sees a kana and types its romaji (or the kana itself).
 */
import { canonJa, type KanaEntry, type KanaGroup, type KanaScript, kanaEntries } from './index.js';

export interface KanaQuizFilter {
  script?: KanaScript;
  group?: KanaGroup;
}

export interface KanaAnswer {
  entry: KanaEntry;
  typed: string;
  correct: boolean;
}

export interface KanaQuizSummary {
  total: number;
  correct: number;
  percent: number;
}

/** Every kana matching the filter, with each kana character listed once (romaji is unique per character). */
export function quizPool(filter: KanaQuizFilter = {}): KanaEntry[] {
  const seen = new Set<string>();
  return kanaEntries(filter).filter((e) => {
    if (seen.has(e.kana)) return false;
    seen.add(e.kana);
    return true;
  });
}

/** Up to `count` distinct entries in random order (Fisher-Yates). `random` is injectable for tests. */
export function pickQuestions(pool: readonly KanaEntry[], count: number, random: () => number = Math.random): KanaEntry[] {
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.max(0, count));
}

/**
 * True when the typed answer is the entry's romaji (case and spaces ignored) or the kana itself
 * (hiragana or katakana). A kana-typed answer is compared after conversion to hiragana.
 */
export function isCorrect(entry: KanaEntry, typed: string): boolean {
  const text = typed.trim();
  if (!text) return false;
  if (text.toLowerCase().replace(/\s+/g, '') === entry.romaji) return true;
  return canonJa(text) === canonJa(entry.kana);
}

export function summarize(answers: readonly KanaAnswer[]): KanaQuizSummary {
  const total = answers.length;
  const correct = answers.filter((a) => a.correct).length;
  return { total, correct, percent: total === 0 ? 0 : Math.round((correct / total) * 100) };
}
