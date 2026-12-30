import { type GrammarAttempt, pickExamples } from '@japanize/grammar';
import { useRouteParams } from '@japanize/router';
import type { GrammarPattern } from '@japanize/shared';
import { useRef, useState } from 'react';
import { useLearnHost } from '@/data/learnContext';
import { useRecordAttempt } from './useRecordAttempt';

/** Soal satu sesi per pola (dipilih sekali saat mount) beserta pencatatan jawabannya. */
export function usePatternExamples(patterns: readonly GrammarPattern[], route: 'build' | 'translate') {
  const { patternId, count } = useRouteParams(route) ?? {};
  const [examples] = useState(() => pickExamples(patterns, { patternId, count }));
  const { record: save, failed } = useRecordAttempt();
  const learn = useLearnHost();
  const answered = useRef({ total: 0, correct: 0 });
  const record = (attempt: GrammarAttempt) => {
    save(attempt);
    const tally = answered.current;
    tally.total += 1;
    if (attempt.grade.verdict === 'correct') tally.correct += 1;
    // sesi dari halaman Learn dilaporkan begitu semua soal terjawab
    if (tally.total === examples.length) learn.report(tally.total, tally.correct);
  };
  /** props layar penutup */
  const end = { patterns, available: examples.length, saveFailed: failed };
  return { examples, record, end };
}
