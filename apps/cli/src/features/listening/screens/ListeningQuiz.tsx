import { score, type Track } from '@japanize/listening';
import { Box, Text, useInput } from 'ink';
import type React from 'react';
import { useState } from 'react';
import { PALETTE } from '../../../shared/lib/theme.js';

export function ListeningQuiz({ track, active }: { track: Track; active: boolean }): React.JSX.Element {
  const questions = track.questions ?? [];
  const [answers, setAnswers] = useState<boolean[]>([]);
  const result = score(questions, answers);
  const index = result.answered;

  useInput(
    (input, key) => {
      if (key.meta || key.ctrl || (input !== 'o' && input !== 'x')) return;
      if (index < questions.length) setAnswers([...answers, input === 'o']);
    },
    { isActive: active },
  );

  if (questions.length === 0) return <Text dimColor>Trek ini tidak punya soal.</Text>;

  return (
    <Box flexDirection="column">
      {questions.slice(0, index + 1).map((q, i) => (
        <Text
          // biome-ignore lint/suspicious/noArrayIndexKey: the question list never reorders
          key={i}
          color={answers[i] === undefined ? undefined : answers[i] === q.answer ? PALETTE.ok : PALETTE.err}
        >
          {i + 1}. {q.text}
          {answers[i] === undefined
            ? '  (o benar / x salah)'
            : answers[i] === q.answer
              ? '  ✓'
              : `  ✗ jawaban: ${q.answer ? 'o' : 'x'}`}
        </Text>
      ))}
      {index === questions.length && (
        <Text bold>
          Skor {result.correct}/{result.total}
        </Text>
      )}
    </Box>
  );
}
