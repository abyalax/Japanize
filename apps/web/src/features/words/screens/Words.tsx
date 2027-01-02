import { useRouteParams } from '@japanize/router';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { ListRow } from '@/components/Card';
import { PillGroup } from '@/components/PillGroup';
import { EmptyState, ErrorState, LoadingRows } from '@/components/States';
import { TextInput } from '@/components/TextInput';
import type { CardRecord } from '@/data/types';
import { useT, useWebUi } from '@/lib/i18n';
import { useNavigator } from '@/lib/navigation';
import { WordSheet } from '../components/WordSheet';
import { useWords } from '../hooks/useWords';

const ALL = 'all';

export function Words() {
  const t = useT();
  const ui = useWebUi();
  const { lesson } = useRouteParams('words') ?? {};
  const navigator = useNavigator();
  const words = useWords(lesson);
  /** null = sheet tertutup */
  const [sheet, setSheet] = useState<{ record?: CardRecord } | null>(null);
  const [notice, setNotice] = useState('');

  const show = (next: number | undefined) => navigator.go('words', { lesson: next });
  const pills = [
    { value: ALL, label: t('all') },
    ...words.lessons.map(({ number }) => ({ value: String(number), label: t('lessonN', { n: number }) })),
  ];
  const newLesson = lesson ?? words.lessons.at(-1)?.number ?? 1;

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-5 lg:max-w-5xl">
      {words.status === 'loading' && <LoadingRows />}
      {words.status === 'error' && <ErrorState message={t('wordsErr')} onRetry={words.reload} />}
      {words.status === 'ready' && (
        <>
          <TextInput
            aria-label={ui.filterWords}
            placeholder={ui.filterWords}
            value={words.filter}
            onChange={(event) => words.setFilter(event.target.value)}
          />
          <PillGroup
            label={ui.lesson}
            options={pills}
            value={lesson === undefined ? ALL : String(lesson)}
            onChange={(value) => show(value === ALL ? undefined : Number(value))}
          />
          <output className="block text-xs text-muted-foreground empty:hidden">{notice}</output>
          {words.records.length === 0 ? (
            <EmptyState
              message={t('noWordsFilter')}
              actionLabel={t('showAllWords')}
              onAction={() => {
                words.setFilter('');
                show(undefined);
              }}
            />
          ) : (
            <ul className="grid grid-cols-1 gap-2 lg:grid-cols-2">
              {words.records.map((record) => (
                <li key={record.key}>
                  <ListRow
                    title={record.card.ja}
                    subtitle={record.card.idn}
                    trailing={record.source === 'user' ? `L${record.card.lesson} · ${t('editShort')}` : `L${record.card.lesson}`}
                    onClick={record.source === 'user' ? () => setSheet({ record }) : undefined}
                  />
                </li>
              ))}
            </ul>
          )}
          <Button variant="secondary" onClick={() => setSheet({})}>
            {t('addWord')}
          </Button>
        </>
      )}
      {sheet && (
        <WordSheet
          record={sheet.record}
          defaultLesson={newLesson}
          onClose={() => setSheet(null)}
          onDone={(message, changed) => {
            setSheet(null);
            setNotice(message);
            words.reload();
            // kata baru di pelajaran lain: pindah ke sana supaya terlihat
            if (lesson !== undefined && changed !== lesson) show(changed);
          }}
        />
      )}
    </div>
  );
}
