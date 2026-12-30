import type { Settings } from '@japanize/shared';
import { useState } from 'react';
import { useQuery, useRepositories } from '@/data/context';
import type { Repositories } from '@/data/types';

async function loadSettingsScreen({ settings, vocabulary }: Repositories) {
  const [stored, lessons, customDeck] = await Promise.all([
    settings.load(),
    vocabulary.getLessonSummaries(),
    vocabulary.hasCustomDeck(),
  ]);
  return { settings: stored, lessons: lessons.map(({ number }) => number), customDeck };
}

/** Perubahan langsung tampil, lalu disimpan; tidak ada tombol Save. */
export function useSettings() {
  const query = useQuery(loadSettingsScreen);
  const load = useRepositories();
  const [changes, setChanges] = useState<Partial<Settings>>({});
  const [saveFailed, setSaveFailed] = useState(false);

  const data = query.status === 'ready' ? query.data : undefined;
  const settings = data && { ...data.settings, ...changes };

  const change = (patch: Partial<Settings>) => {
    if (!settings) return;
    const next = { ...settings, ...patch };
    setChanges((previous) => ({ ...previous, ...patch }));
    load()
      .then((repositories) => repositories.settings.save(next))
      .then(
        () => setSaveFailed(false),
        (error: unknown) => {
          console.error(error);
          setSaveFailed(true);
        },
      );
  };

  return {
    status: query.status,
    retry: query.retry,
    settings,
    lessons: data?.lessons ?? [],
    customDeck: data?.customDeck ?? false,
    saveFailed,
    change,
  };
}
