import { kana } from '@japanize/core';
import { WEB_TEXT } from '@japanize/i18n';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { PillGroup } from '@/components/PillGroup';
import { CharGrid } from '@/components/Practice';
import { QueryView } from '@/components/QueryView';
import { useQuery } from '@/data/context';
import type { Repositories } from '@/data/types';
import { useMessages, useWebUi } from '@/lib/i18n';
import { useNavigator } from '@/lib/navigation';

const SCRIPTS = [
  { value: 'hiragana', label: 'Hiragana' },
  { value: 'katakana', label: 'Katakana' },
] as const;

const GROUPS: readonly { id: kana.KanaGroup; title: string }[] = [
  { id: 'seion', title: 'Basic' },
  { id: 'dakuon', title: 'Dakuon' },
  { id: 'handakuon', title: 'Handakuon' },
  { id: 'youon', title: 'Youon' },
];

const loadHideRomaji = async ({ settings }: Repositories) => (await settings.load()).hideRomaji;

export function Kana() {
  const ui = useWebUi();
  const text = useMessages(WEB_TEXT);
  const [script, setScript] = useState<kana.KanaScript>('hiragana');
  const query = useQuery(loadHideRomaji);
  const navigator = useNavigator();

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-5">
      <PillGroup label={ui.script} options={SCRIPTS} value={script} onChange={setScript} />
      <QueryView query={query} errorMessage="The chart could not be loaded.">
        {(hideRomaji) =>
          GROUPS.map((group) => (
            <section key={group.id} className="space-y-2">
              <h2 className="text-sm font-semibold text-primary">{group.title}</h2>
              <CharGrid
                items={kana
                  .kanaEntries({ script, group: group.id })
                  .map((entry) => ({ char: entry.kana, reading: hideRomaji ? '' : entry.romaji }))}
              />
            </section>
          ))
        }
      </QueryView>
      <Button onClick={() => navigator.go('kanaquiz')}>{text.practiceKana}</Button>
    </div>
  );
}
