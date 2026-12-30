import type { Settings } from '@japanize/shared';
import { useCallback, useState } from 'react';
import { useQuery, useRepositories } from '@/data/context';
import type { Repositories } from '@/data/types';
import { useNavigator } from '@/lib/navigation';

export const SESSION_LENGTHS = [5, 10, 15] as const;
const PREVIEW_WORDS = 2;

export interface LessonOption {
  number: number;
  wordCount: number;
  preview: string;
}

async function loadDashboard({ vocabulary, settings }: Repositories) {
  const [lessons, cards, stored] = await Promise.all([vocabulary.getLessonSummaries(), vocabulary.getCards(), settings.load()]);
  const options: LessonOption[] = lessons.map(({ number, cardCount }) => ({
    number,
    wordCount: cardCount,
    preview: cards
      .filter((card) => card.lesson === number)
      .slice(0, PREVIEW_WORDS)
      .map((card) => card.ja)
      .join('、'),
  }));
  return { lessons: options, settings: stored };
}

export function useDashboard() {
  const query = useQuery(loadDashboard);
  const load = useRepositories();
  const navigator = useNavigator();
  const [changes, setChanges] = useState<Partial<Settings>>({});

  const data = query.status === 'ready' ? query.data : undefined;
  const settings = data && { ...data.settings, ...changes };
  const lesson = data?.lessons.find((option) => String(option.number) === settings?.lessons)?.number;
  const count = settings?.count ?? 10;

  const save = useCallback(
    async (next: Settings) => {
      const { settings: repository } = await load();
      await repository.save(next);
    },
    [load],
  );

  const change = (patch: Partial<Settings>) => {
    if (!settings) return;
    setChanges((previous) => ({ ...previous, ...patch }));
    // gagal menyimpan tidak menghalangi latihan: pilihan tetap berlaku di layar ini
    save({ ...settings, ...patch }).catch((error: unknown) => console.error(error));
  };

  const start = async () => {
    if (!settings) return;
    // simpan dulu: romaji dan hints dibaca layar quiz dari settings
    await save(settings).catch((error: unknown) => console.error(error));
    // "All" (0) tidak ditaruh di URL: quiz membacanya dari settings
    navigator.go('quiz', { session: Date.now(), lesson, count: count || undefined });
  };

  return { status: query.status, retry: query.retry, lessons: data?.lessons ?? [], settings, lesson, count, change, start };
}
