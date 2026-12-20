import { Box, Text } from 'ink';
import { useState } from 'react';
import { SKIP_WORDS, STOP_WORDS } from '../../../lib/quiz';
import { PALETTE } from '../../../lib/theme';
import { answerColor } from '../colorUtils';
import type { InputProps } from '.';
import { parseChoice } from '.';
import { QuizPrompt } from './QuizPrompt';

export function QuizChoiceInput({ question, quiz, notify }: InputProps): React.JSX.Element {
  const [value, setValue] = useState('');
  const n = question.choices.length;

  const submit = (raw: string) => {
    const low = raw.trim().toLowerCase();
    setValue('');
    if (!low) return;
    if (SKIP_WORDS.has(low)) return quiz.skip();
    if (STOP_WORDS.has(low)) return quiz.stop();
    const index = parseChoice(low, n);
    if (index === null) {
      notify(`Ketik angka 1-${n} (atau huruf a-${String.fromCharCode('a'.charCodeAt(0) + n - 1)}); /skip atau /stop.`);
      return;
    }
    quiz.submitChoice(index);
  };

  return (
    <Box flexDirection="column" marginTop={1}>
      {question.choices.map((option) => (
        <Text key={option}>
          {'  '}
          <Text color={PALETTE.warn}>{question.choices.indexOf(option) + 1}</Text>
          {'  '}
          <Text color={answerColor(question)}>{option}</Text>
        </Text>
      ))}
      <QuizPrompt label="pilih" value={value} onChange={setValue} onSubmit={submit} />
    </Box>
  );
}
