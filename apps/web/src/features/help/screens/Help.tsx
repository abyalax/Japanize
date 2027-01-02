import { fill, SCREEN_TEXT } from '@japanize/i18n';
import { useState } from 'react';
import { Card, ListRow } from '@/components/Card';
import { TextInput } from '@/components/TextInput';
import { useMessages, useT } from '@/lib/i18n';
import { useOpenRoute } from '@/lib/navigation';
import { HELP } from '../content';

export function Help() {
  const text = useMessages(SCREEN_TEXT);
  const t = useT();
  const [query, setQuery] = useState('');
  const open = useOpenRoute();
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const items = HELP.map((item) => ({ title: t(item.title), body: t(item.body), route: item.route })).filter(({ title, body }) =>
    words.every((word) => `${title} ${body}`.toLowerCase().includes(word)),
  );

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-5">
      <TextInput
        aria-label={text.helpSearch}
        placeholder={text.helpSearch}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {items.length === 0 ? (
        <Card className="text-center">
          <p className="text-sm text-muted-foreground">{fill(text.helpNoMatch, { q: query })}</p>
        </Card>
      ) : (
        <ul className="space-y-2">
          {items.map(({ title, body, route }) => (
            <li key={title}>
              <ListRow title={title} subtitle={body} onClick={route && (() => open(route))} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
