import { meaningOf, searchAllCards, searchItems } from '@japanize/core/search';
import { useDeferredValue, useMemo, useState } from 'react';
import { useQuery } from '@/data/context';
import type { Repositories } from '@/data/types';
import { useLocale, useT } from '@/lib/i18n';

export type SearchType = 'all' | 'words' | 'sentences' | 'patterns';

export interface SearchHit {
  id: string;
  title: string;
  subtitle: string;
  trailing: string;
}

async function loadSearch({ vocabulary, grammar }: Repositories) {
  const [records, patterns] = await Promise.all([vocabulary.getCardRecords(), grammar.getPatterns()]);
  const sentences = patterns.flatMap((pattern) =>
    // `plain`: kalimat tanpa spasi, supaya "わたしは" cocok dengan "わたし は"
    pattern.examples.map((example) => ({ ...example, plain: example.ja.replace(/\s+/g, '') })),
  );
  return { records, patterns, sentences };
}

export function useSearch() {
  const t = useT();
  const locale = useLocale();
  const query = useQuery(loadSearch);
  const [text, setText] = useState('');
  const [type, setType] = useState<SearchType>('all');
  const deferred = useDeferredValue(text);
  const data = query.status === 'ready' ? query.data : undefined;

  const hits = useMemo((): SearchHit[] => {
    if (!data) return [];
    const wants = (kind: SearchType) => type === 'all' || type === kind;
    const words = wants('words')
      ? searchAllCards(data.records, deferred, locale).map(({ key, card }) => ({
          id: `word:${key}`,
          title: card.ja,
          subtitle: meaningOf(card, locale).text,
          trailing: `L${card.lesson}`,
        }))
      : [];
    const sentences = wants('sentences')
      ? searchItems(data.sentences, deferred, ['ja', 'plain', 'idn']).map((example) => ({
          id: `sentence:${example.id}`,
          title: example.ja,
          subtitle: example.idn,
          trailing: t('sentenceTrailing'),
        }))
      : [];
    const patterns = wants('patterns')
      ? searchItems(data.patterns, deferred, ['title', 'formula', 'explanation']).map((pattern) => ({
          id: `pattern:${pattern.id}`,
          title: pattern.formula,
          subtitle: pattern.title,
          trailing: t('patternTrailing'),
        }))
      : [];
    return [...words, ...sentences, ...patterns];
  }, [data, deferred, type, t, locale]);

  return { status: query.status, retry: query.retry, text, setText, type, setType, hits };
}
