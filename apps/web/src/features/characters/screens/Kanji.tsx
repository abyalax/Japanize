import { kana, shuffle } from '@japanize/core';
import { WEB_TEXT } from '@japanize/i18n';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { PillGroup } from '@/components/PillGroup';
import { CharGrid } from '@/components/Practice';
import { QueryView } from '@/components/QueryView';
import { type DrillItem, TypedDrill } from '@/components/TypedDrill';
import { useQuery } from '@/data/context';
import type { KanjiEntry, Repositories } from '@/data/types';
import { useMessages, useT, useWebUi } from '@/lib/i18n';

const QUESTIONS = 10;

const LEVELS = [
  { value: 'N5', label: 'N5' },
  { value: 'N4', label: 'N4' },
  { value: 'N3', label: 'N3' },
] as const;

const loadKanji = ({ kanji }: Repositories) => kanji.all();

/** "ひと.つ" dan "-び" di data hanya penanda okurigana/imbuhan. */
const reading = (text: string) => kana.canonJa(text, { romaji: true });

function toItem({ char, meanings, on, kun }: KanjiEntry): DrillItem {
  const readings = new Set([...on, ...kun].map(reading));
  return {
    prompt: char,
    answer: [meanings.join(', '), [...on, ...kun].join('、')].join(' · '),
    check: (typed) => meanings.includes(typed.trim().toLowerCase()) || readings.has(reading(typed)),
  };
}

export function Kanji() {
  const t = useT();
  const ui = useWebUi();
  const text = useMessages(WEB_TEXT);
  const query = useQuery(loadKanji);
  const [level, setLevel] = useState<KanjiEntry['level']>('N5');
  const [drill, setDrill] = useState<{ round: number; items: DrillItem[] } | null>(null);

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-5">
      <QueryView query={query} errorMessage={t('kanjiErr')}>
        {(all) => {
          const shown = all.filter((entry) => entry.level === level);
          const start = () =>
            setDrill({
              round: (drill?.round ?? 0) + 1,
              items: shuffle([...shown], Math.random)
                .slice(0, QUESTIONS)
                .map(toItem),
            });
          if (drill) {
            return (
              <TypedDrill
                key={drill.round}
                items={drill.items}
                note={ui.typeMeaningOrReading}
                label={ui.meaningOrReading}
                onAgain={start}
                exitLabel={t('backToKanji')}
                onExit={() => setDrill(null)}
              />
            );
          }
          return (
            <>
              <PillGroup label={ui.level} options={LEVELS} value={level} onChange={setLevel} />
              <CharGrid items={shown.map((entry) => ({ char: entry.char, reading: entry.meanings[0] ?? '' }))} />
              <Button onClick={start}>{text.practiceKanji}</Button>
            </>
          );
        }}
      </QueryView>
    </div>
  );
}
