import { pickExamples } from '@japanize/grammar';
import { useRouteParams } from '@japanize/router';
import type { GrammarPattern } from '@japanize/shared';
import { useState } from 'react';
import { useRecordAttempt } from './useRecordAttempt';

/** Soal satu sesi per pola (dipilih sekali saat mount) beserta pencatatan jawabannya. */
export function usePatternExamples(patterns: readonly GrammarPattern[], route: 'build' | 'translate') {
  const { patternId, count } = useRouteParams(route) ?? {};
  const [examples] = useState(() => pickExamples(patterns, { patternId, count }));
  const { record, failed } = useRecordAttempt();
  /** props layar penutup */
  const end = { patterns, available: examples.length, saveFailed: failed };
  return { examples, record, end };
}
