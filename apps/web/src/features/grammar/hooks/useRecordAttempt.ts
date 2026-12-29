import { kana } from '@japanize/core';
import type { GrammarAttempt } from '@japanize/grammar';
import { useCallback, useState } from 'react';
import { useRepositories } from '@/data/context';

/** Jawaban Jepang boleh romaji atau katakana. */
export const japaneseCanon = (text: string): string => kana.canonJa(text, { romaji: true });

export function useRecordAttempt() {
  const load = useRepositories();
  const [failed, setFailed] = useState(false);

  const record = useCallback(
    ({ example, patternId, exercise, grade, at }: GrammarAttempt) => {
      load()
        .then(({ grammar }) =>
          grammar.recordAttempt({
            patternId,
            exampleId: example.id,
            exercise,
            verdict: grade.verdict,
            mistakeKind: grade.mistakeKind,
            givenText: grade.given,
            expectedText: grade.expected,
            at: new Date(at),
          }),
        )
        .catch((error: unknown) => {
          console.error(error);
          setFailed(true);
        });
    },
    [load],
  );

  return { record, failed };
}
