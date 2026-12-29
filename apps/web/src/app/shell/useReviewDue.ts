import { useEffect, useState } from 'react';
import { useRepositories } from '@/data/context';
import { loadWordProgress } from '@/data/progress';

/** Titik di bottom nav. `trigger` berubah tiap pindah halaman supaya dihitung ulang. */
export function useReviewDue(trigger: string): boolean {
  const load = useRepositories();
  const [due, setDue] = useState(false);

  // biome-ignore lint/correctness/useExhaustiveDependencies: trigger memicu hitung ulang
  useEffect(() => {
    let active = true;
    load()
      .then(loadWordProgress)
      .then(({ cards, store }) => active && setDue(store.dueCards(cards, 1).length > 0))
      // hanya hiasan: kegagalan data sudah dilaporkan oleh layarnya sendiri
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [load, trigger]);

  return due;
}
