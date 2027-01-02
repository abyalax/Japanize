import { WEB_TEXT } from '@japanize/i18n';
import { useRouteParams } from '@japanize/router';
import type { GrammarPattern, PatternStat } from '@japanize/shared';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { Card, ListRow } from '@/components/Card';
import { QueryView } from '@/components/QueryView';
import { EmptyState } from '@/components/States';
import { TextInput } from '@/components/TextInput';
import { useMessages, useT, useWebUi } from '@/lib/i18n';
import { useNavigator } from '@/lib/navigation';
import { useGrammarData } from '../hooks/useGrammarData';

const accuracy = ({ seen, correct }: PatternStat) => (seen ? `${Math.round((correct / seen) * 100)}%` : 'new');

function matches(pattern: GrammarPattern, query: string): boolean {
  const fields = [pattern.title, pattern.formula, pattern.explanation, ...pattern.examples.flatMap((e) => [e.ja, e.idn])];
  return fields.some((field) => field.toLowerCase().includes(query));
}

function PatternDetail({ pattern }: { pattern: GrammarPattern }) {
  const t = useT();
  const text = useMessages(WEB_TEXT);
  const navigator = useNavigator();
  const start = (route: 'build' | 'translate') => navigator.go(route, { patternId: pattern.id, session: Date.now() });
  return (
    <>
      <Card>
        <h2 className="break-words font-jp text-xl font-semibold text-primary">{pattern.formula}</h2>
        <p className="text-sm font-medium" lang="id">
          {pattern.title}
        </p>
        <p className="text-sm text-muted-foreground" lang="id">
          {pattern.explanation}
        </p>
      </Card>
      <ul className="space-y-2">
        {pattern.examples.map((example) => (
          <li key={example.id}>
            <ListRow title={example.ja} subtitle={example.idn} />
          </li>
        ))}
      </ul>
      <Button onClick={() => start('build')}>{text.buildSentences}</Button>
      <Button variant="secondary" onClick={() => start('translate')}>
        {t('hubTranslate')}
      </Button>
    </>
  );
}

export function Patterns() {
  const t = useT();
  const ui = useWebUi();
  const patternId = useRouteParams('patterns')?.patternId;
  const query = useGrammarData();
  const navigator = useNavigator();
  const [search, setSearch] = useState('');

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-5">
      <QueryView query={query} errorMessage={t('patternsErr')}>
        {({ patterns, statOf }) => {
          if (patternId) {
            const pattern = patterns.find((p) => p.id === patternId);
            return pattern ? (
              <PatternDetail pattern={pattern} />
            ) : (
              <EmptyState
                message={t('patternNotFound')}
                actionLabel={t('allPatterns')}
                onAction={() => navigator.go('patterns')}
              />
            );
          }
          const found = patterns.filter((p) => matches(p, search.trim().toLowerCase()));
          return (
            <>
              <TextInput
                aria-label={ui.searchPatterns}
                placeholder={ui.searchPatterns}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              {found.length === 0 ? (
                <EmptyState message={t('noPatternsMatch')} actionLabel={t('clearSearch')} onAction={() => setSearch('')} />
              ) : (
                <ul className="space-y-2">
                  {found.map((pattern) => (
                    <li key={pattern.id}>
                      <ListRow
                        title={pattern.formula}
                        subtitle={pattern.title}
                        trailing={accuracy(statOf(pattern.id))}
                        onClick={() => navigator.go('patterns', { patternId: pattern.id, session: Date.now() })}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </>
          );
        }}
      </QueryView>
    </div>
  );
}
