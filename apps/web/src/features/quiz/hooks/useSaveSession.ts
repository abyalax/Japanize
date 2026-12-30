import { type QuizRun, resultOk, type StatsStore } from '@japanize/core';
import { type QuizOutcome, sessionRecord } from '@japanize/hooks';
import { useState } from 'react';
import { useRepositories } from '@/data/context';
import { useLearnHost } from '@/data/learnContext';

/** Simpan sesi (selesai maupun ditinggalkan) beserta statistik per kata. */
export function useSaveSession(stats: StatsStore) {
  const load = useRepositories();
  const learn = useLearnHost();
  const [failed, setFailed] = useState(false);

  const save = (run: QuizRun, { summary }: QuizOutcome) => {
    learn.report(run.results.length, run.results.filter(resultOk).length);
    const record = sessionRecord(run, summary, stats);
    load()
      .then((repositories) => repositories.stats.recordQuizSession(record))
      .catch((error: unknown) => {
        console.error(error);
        setFailed(true);
      });
  };

  return { save, failed };
}
