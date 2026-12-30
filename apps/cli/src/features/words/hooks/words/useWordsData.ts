import { type DB, getCardRecords, getLessonSummaries } from '@japanize/database';
import Fuse from 'fuse.js';
import { useMemo } from 'react';
import type { WordsData } from '../../components';

export function useWordsData(db: DB, lesson: number | null, version: number, query: string): WordsData {
  const summaries = useMemo(() => getLessonSummaries(db), [db]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: version needed to trigger re-fetch when data changes
  const records = useMemo(
    () => (lesson === null ? [] : lesson === -1 ? getCardRecords(db) : getCardRecords(db, [lesson])),
    [db, lesson, version],
  );
  const fuse = useMemo(
    () =>
      new Fuse(records, {
        keys: ['card.ja', 'card.idn', 'card.jaVariants', 'card.idVariants'],
        threshold: 0.35,
        ignoreLocation: true,
      }),
    [records],
  );
  const filteredRecords = useMemo(
    () => (query.trim() ? fuse.search(query.trim()).map(({ item }) => item) : records),
    [fuse, query, records],
  );

  return { summaries, records, fuse, filteredRecords };
}
