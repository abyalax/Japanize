import { WEB_TEXT } from '@japanize/i18n';
import type { GeneratedSentence } from '@japanize/sentences';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { ListRow } from '@/components/Card';
import { PillGroup } from '@/components/PillGroup';
import { QueryView } from '@/components/QueryView';
import { useQuery } from '@/data/context';
import type { Repositories } from '@/data/types';
import { useMessages, useT, useWebUi } from '@/lib/i18n';
import { useNavigator } from '@/lib/navigation';
import { sampleSentence } from '@/lib/sentenceSample';

interface Example {
  lesson: number;
  sentence: GeneratedSentence;
}

async function loadExamples({ sentences }: Repositories): Promise<Example[]> {
  const [patterns, words] = await Promise.all([sentences.getPatterns(), sentences.getVocabulary()]);
  return patterns.flatMap((pola) => {
    const sentence = sampleSentence(pola, words);
    return sentence ? [{ lesson: pola.lesson, sentence }] : [];
  });
}

/** Data belum punya terjemahan kalimat utuh, jadi yang ditampilkan arti tiap isian. */
function gloss({ topic, tokens }: GeneratedSentence): string {
  const slots = tokens.flatMap((token) => (token.kind === 'slot' && token.entry ? [token.entry.arti] : []));
  return `${topic.replace(/_/g, ' ')} · ${slots.join(' · ')}`;
}

export function Sentences() {
  const t = useT();
  const ui = useWebUi();
  const text = useMessages(WEB_TEXT);
  const query = useQuery(loadExamples);
  const navigator = useNavigator();
  const [selected, setSelected] = useState('all');

  const practice = (params: { lesson?: number; patternId?: string }) => navigator.go('pola', { ...params, session: Date.now() });

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-5">
      <QueryView query={query} errorMessage={t('sentencesErr')}>
        {(examples) => {
          const lessons = [...new Set(examples.map((example) => example.lesson))].sort((a, b) => a - b);
          const lesson = selected === 'all' ? undefined : Number(selected);
          const options = [
            { value: 'all', label: t('all') },
            ...lessons.map((number) => ({ value: String(number), label: t('lessonN', { n: number }) })),
          ];
          return (
            <>
              <PillGroup label={ui.lesson} options={options} value={selected} onChange={setSelected} />
              <ul className="space-y-2">
                {examples
                  .filter((example) => lesson === undefined || example.lesson === lesson)
                  .map(({ sentence }) => (
                    <li key={sentence.polaId}>
                      <ListRow
                        title={sentence.sentence}
                        subtitle={gloss(sentence)}
                        onClick={() => practice({ patternId: String(sentence.polaId) })}
                      />
                    </li>
                  ))}
              </ul>
              <Button onClick={() => practice({ lesson })}>{text.practiceSentences}</Button>
            </>
          );
        }}
      </QueryView>
    </div>
  );
}
