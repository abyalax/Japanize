import type { WebStringKey } from '@japanize/i18n';
import { useEffect, useRef } from 'react';
import { ListRow } from '@/components/Card';
import { PillGroup } from '@/components/PillGroup';
import { EmptyState, ErrorState, LoadingRows } from '@/components/States';
import { TextInput } from '@/components/TextInput';
import { useT, useWebUi } from '@/lib/i18n';
import { type SearchType, useSearch } from '../hooks/useSearch';

const TYPE_KEYS: readonly { value: SearchType; key: WebStringKey }[] = [
  { value: 'all', key: 'all' },
  { value: 'words', key: 'wordsTab' },
  { value: 'sentences', key: 'sentencesTab' },
  { value: 'patterns', key: 'patternsTab' },
];

export function Search() {
  const ui = useWebUi();
  const t = useT();
  const types = TYPE_KEYS.map(({ value, key }) => ({ value, label: t(key) }));
  const search = useSearch();
  const input = useRef<HTMLInputElement>(null);
  const ready = search.status === 'ready';

  useEffect(() => {
    if (ready) input.current?.focus();
  }, [ready]);

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-5">
      {search.status === 'loading' && <LoadingRows />}
      {search.status === 'error' && <ErrorState message={t('searchErr')} onRetry={search.retry} />}
      {ready && (
        <>
          <TextInput
            ref={input}
            aria-label={ui.searchKanaKanjiMeaning}
            placeholder={ui.searchKanaKanjiMeaning}
            value={search.text}
            onChange={(event) => search.setText(event.target.value)}
          />
          <PillGroup label={ui.resultType} options={types} value={search.type} onChange={search.setType} />
          {search.hits.length === 0 ? (
            <EmptyState message={t('nothingMatches')} actionLabel={t('clearSearch')} onAction={() => search.setText('')} />
          ) : (
            <ul aria-label={ui.results} className="space-y-2">
              {search.hits.map((hit) => (
                <li key={hit.id}>
                  <ListRow title={hit.title} subtitle={hit.subtitle} trailing={hit.trailing} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
