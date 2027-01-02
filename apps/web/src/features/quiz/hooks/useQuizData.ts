import {
  buildQuestions,
  type Question,
  type QuizConfig,
  QuizError,
  type QuizStats,
  quizConfig,
  StatsStore,
} from '@japanize/core';
import type { QuizSource } from '@japanize/router';
import { cardKey, parseLessons, type Settings } from '@japanize/shared';
import { useCallback } from 'react';
import { useQuery } from '@/data/context';
import { loadMissedKeys } from '@/data/progress';
import type { Repositories } from '@/data/types';

export interface QuizData {
  /** kosong bila pilihan tidak menghasilkan soal */
  questions: Question[];
  config: QuizConfig;
  settings: Settings;
  stats: StatsStore;
}

/** Parameter URL menang; tanpa parameter (mis. dibuka dari bottom nav) pakai settings. */
export function useQuizData(lesson: number | undefined, count: number | undefined, source?: QuizSource) {
  const load = useCallback(
    async (repositories: Repositories): Promise<QuizData> => {
      const { vocabulary, settings, stats } = repositories;
      const [cards, stored, wordStats] = await Promise.all([vocabulary.getCards(), settings.load(), stats.getAllWordStats()]);
      const config = quizConfig({
        direction: stored.direction,
        locale: stored.locale,
        // kata jatuh tempo, lemah, atau salah bisa berasal dari pelajaran mana pun
        lessons: source ? null : lesson === undefined ? parseLessons(stored.lessons) : [lesson],
        due: source === 'due',
        // "missed" memakai jalur prioritas yang sama dengan weak, dengan pemilih sendiri di bawah
        weak: source === 'weak' || source === 'missed',
        mode: stored.mode,
        typo: stored.typo,
        // 0 = semua kata
        count: count ?? stored.count,
        shuffle: stored.shuffle,
        hints: stored.hints,
        choices: stored.choices,
      });
      const store = new StatsStore(wordStats);
      let selector: QuizStats = store;
      if (source === 'missed') {
        const missed = await loadMissedKeys(repositories);
        selector = {
          recordVerdict: (key, verdict, hints) => store.recordVerdict(key, verdict, hints),
          dueCards: (pool, limit) => store.dueCards(pool, limit),
          weakCards: (pool) => pool.filter((card) => missed.has(cardKey(card))),
        };
      }
      let questions: Question[] = [];
      try {
        questions = buildQuestions(cards, config, selector);
        // soal tanpa pengecoh tidak bisa dijawab sebagai pilihan ganda
        if (config.mode === 'choice') questions = questions.filter((question) => question.choices.length > 1);
      } catch (error) {
        if (!(error instanceof QuizError)) throw error;
      }
      return { questions, config, settings: stored, stats: store };
    },
    [lesson, count, source],
  );
  return useQuery(load);
}
