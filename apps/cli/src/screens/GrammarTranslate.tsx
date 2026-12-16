import { grammar } from '@japanize/core';
import type { DB } from '@japanize/database';
import { useTranslationSession } from '@japanize/hooks';
import { GRAMMAR_EXERCISE_LABEL, type GrammarPattern } from '@japanize/shared';
import { Box, Text, useInput } from 'ink';
import TextInput from 'ink-text-input';
import type React from 'react';
import { useEffect, useState } from 'react';
import { GrammarFeedback, GrammarSummary } from '../components/GrammarFeedback.js';
import { type GrammarParams, japaneseCanon, persistAttempt } from '../lib/grammar.js';

export interface GrammarTranslateProps {
  db: DB;
  patterns: GrammarPattern[];
  params: GrammarParams;
  /** true selama kolom ketik aktif, supaya "/" "?" tidak membuka command palette/help */
  setCapture: (capturing: boolean) => void;
}

/** P2.3 — terjemahkan kalimat contoh (Indonesia -> Jepang atau Jepang -> Indonesia). Enter kosong = lewati. */
export function GrammarTranslate({ db, patterns, params, setCapture }: GrammarTranslateProps): React.JSX.Element {
  const direction = params.direction ?? 'id-ja';
  const [examples] = useState(() => grammar.pickExamples(patterns, { patternId: params.patternId, count: params.count }));
  const [value, setValue] = useState('');
  const session = useTranslationSession({
    patterns,
    examples,
    direction,
    canon: direction === 'id-ja' ? japaneseCanon() : undefined,
    onAttempt: (attempt) => persistAttempt(db, attempt),
  });

  useEffect(() => {
    setCapture(!session.finished && examples.length > 0);
    return () => setCapture(false);
  }, [session.finished, examples.length, setCapture]);

  useInput((input, key) => {
    if (session.feedback && (key.return || input === ' ')) session.next();
  });

  const label = GRAMMAR_EXERCISE_LABEL[direction === 'id-ja' ? 'translate-id-ja' : 'translate-ja-id'];

  if (examples.length === 0) {
    return (
      <Box paddingX={1}>
        <Text color="yellow">Tidak ada soal untuk dipilih. Cek /patterns.</Text>
      </Box>
    );
  }

  if (session.finished || !session.current) {
    const titles = new Map(patterns.map((p) => [p.id, p.title] as const));
    return (
      <Box flexDirection="column" paddingX={1}>
        <Text bold color="magenta">
          Terjemahan {label}
        </Text>
        <GrammarSummary summary={session.summary} patternTitles={titles} />
      </Box>
    );
  }

  const { current, pattern, feedback } = session;
  return (
    <Box flexDirection="column" paddingX={1}>
      <Text bold color="magenta">
        Terjemahan {label}{' '}
        <Text dimColor>
          {session.index + 1}/{session.total}
        </Text>
        {pattern && (
          <Text dimColor>
            {' '}
            {'\u2014'} {pattern.title}
          </Text>
        )}
      </Text>

      <Box marginTop={1}>
        <Text>
          Terjemahkan: <Text bold>{current.prompt}</Text>
        </Text>
      </Box>

      {feedback ? (
        <>
          <Box marginTop={1}>
            <Text>
              Jawabanmu: <Text bold>{feedback.grade.given || '(kosong)'}</Text>
            </Text>
          </Box>
          <GrammarFeedback attempt={feedback} />
          <Text dimColor>Enter untuk lanjut.</Text>
        </>
      ) : (
        <>
          <Box marginTop={1}>
            <Text color="cyan">{'\u276F '}</Text>
            <TextInput
              value={value}
              onChange={setValue}
              onSubmit={(text) => {
                session.submit(text);
                setValue('');
              }}
            />
          </Box>
          <Box marginTop={1}>
            <Text dimColor>Enter kirim (kosong = lewati) {'\u00b7'} Esc keluar</Text>
          </Box>
        </>
      )}
    </Box>
  );
}
