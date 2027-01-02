import { useEffect, useRef } from 'react';
import { ListRow } from '@/components/Card';
import { PillGroup } from '@/components/PillGroup';
import { EmptyState, ErrorState, LoadingRows } from '@/components/States';
import { TextInput } from '@/components/TextInput';
import { useWebUi } from '@/lib/i18n';
import { useSearch } from '../hooks/useSearch';

const TYPES = [
  { value: 'all', label: 'All' },
  { value: 'words', label: 'Words' },
  { value: 'sentences', label: 'Sentences' },
  { value: 'patterns', label: 'Patterns' },
] as const;

export function Search() {
  const ui = useWebUi();
  const search = useSearch();
  const input = useRef<HTMLInputElement>(null);
  const ready = search.status === 'ready';

  useEffect(() => {
    if (ready) input.current?.focus();
  }, [ready]);

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-5">
      {search.status === 'loading' && <LoadingRows />}
      {search.status === 'error' && <ErrorState message="Search could not be loaded." onRetry={search.retry} />}
      {ready && (
        <>
          <TextInput
            ref={input}
            aria-label={ui.searchKanaKanjiMeaning}
            placeholder={ui.searchKanaKanjiMeaning}
            value={search.text}
            onChange={(event) => search.setText(event.target.value)}
          />
          <PillGroup label={ui.resultType} options={TYPES} value={search.type} onChange={search.setType} />
          {search.hits.length === 0 ? (
            <EmptyState message="Nothing matches your search." actionLabel="Clear search" onAction={() => search.setText('')} />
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
