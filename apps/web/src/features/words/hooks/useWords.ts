import { filterCards } from '@japanize/core/search';
import { useMemo, useState } from 'react';
import { useQuery } from '@/data/context';
import type { Repositories } from '@/data/types';
import { useLocale } from '@/lib/i18n';

async function loadWords({ vocabulary }: Repositories) {
  const [lessons, records] = await Promise.all([vocabulary.getLessonSummaries(), vocabulary.getCardRecords()]);
  return { lessons, records };
}

/** Daftar kata untuk pelajaran terpilih (undefined = semua) yang cocok dengan kotak filter. */
export function useWords(lesson: number | undefined) {
  const query = useQuery(loadWords);
  const [filter, setFilter] = useState('');
  const data = query.status === 'ready' ? query.data : undefined;
  const locale = useLocale();

  const inLesson = useMemo(
    () => (data?.records ?? []).filter((record) => lesson === undefined || record.card.lesson === lesson),
    [data, lesson],
  );
  const records = useMemo(() => filterCards(inLesson, filter, locale), [inLesson, filter, locale]);

  return {
    status: query.status,
    reload: query.retry,
    lessons: data?.lessons ?? [],
    records,
    filter,
    setFilter,
  };
}
