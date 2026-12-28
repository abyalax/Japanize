import { buildQuestions, type Question, type QuizConfig, QuizError, quizConfig, StatsStore } from '@japanize/core';
import { parseLessons, type Settings } from '@japanize/shared';
import { useCallback } from 'react';
import { useQuery } from '@/data/context';
import type { Repositories } from '@/data/types';

const FALLBACK_COUNT = 10;

export interface QuizData {
  /** kosong bila pilihan tidak menghasilkan soal */
  questions: Question[];
  config: QuizConfig;
  settings: Settings;
  stats: StatsStore;
}

/** Parameter URL menang; tanpa parameter (mis. dibuka dari bottom nav) pakai settings. */
export function useQuizData(lesson: number | undefined, count: number | undefined) {
  const load = useCallback(
    async ({ vocabulary, settings, stats }: Repositories): Promise<QuizData> => {
      const [cards, stored, wordStats] = await Promise.all([vocabulary.getCards(), settings.load(), stats.getAllWordStats()]);
      const config = quizConfig({
        direction: stored.direction,
        lessons: lesson === undefined ? parseLessons(stored.lessons) : [lesson],
        mode: stored.mode,
        typo: stored.typo,
        count: count ?? (stored.count || FALLBACK_COUNT),
        shuffle: stored.shuffle,
        hints: stored.hints,
        choices: stored.choices,
      });
      const store = new StatsStore(wordStats);
      let questions: Question[] = [];
      try {
        questions = buildQuestions(cards, config, store);
        // soal tanpa pengecoh tidak bisa dijawab sebagai pilihan ganda
        if (config.mode === 'choice') questions = questions.filter((question) => question.choices.length > 1);
      } catch (error) {
        if (!(error instanceof QuizError)) throw error;
      }
      return { questions, config, settings: stored, stats: store };
    },
    [lesson, count],
  );
  return useQuery(load);
}
