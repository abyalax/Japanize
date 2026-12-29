import { isOk, StatsStore } from '@japanize/core';
import type { Card } from '@japanize/shared';
import type { Repositories } from './types';

export interface WordProgress {
  cards: Card[];
  store: StatsStore;
}

export async function loadWordProgress({ vocabulary, stats }: Repositories): Promise<WordProgress> {
  const [cards, wordStats] = await Promise.all([vocabulary.getCards(), stats.getAllWordStats()]);
  return { cards, store: new StatsStore(wordStats) };
}

/** Kata yang salah atau dilewati di sesi quiz terakhir. */
export async function loadMissedKeys({ stats }: Repositories): Promise<Set<string>> {
  const last = (await stats.getAllSessionsWithAnswers()).at(-1);
  return new Set(last?.answers.filter((answer) => !isOk(answer.verdict)).map((answer) => answer.cardKey));
}
