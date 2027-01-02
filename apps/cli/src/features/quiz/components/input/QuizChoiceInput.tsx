import { Box, Text, useInput } from 'ink';
import { useState } from 'react';
import { fill } from '@japanize/i18n';
import { useCliText } from '../../../../shell/useCliText';
import { SKIP_WORDS, STOP_WORDS } from '../../../../shared/lib/quiz';
import { PALETTE } from '../../../../shared/lib/theme';
import { type InputProps, parseChoice, QuizPrompt } from '..';
import { answerColor } from '../colorUtils';

export function QuizChoiceInput({ question, quiz, notify, active }: InputProps): React.JSX.Element {
  const ui = useCliText();
  const [value, setValue] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const text = useCliText();
  const n = question.choices.length;

  useInput(
    (_, key) => {
      if (n === 0) return;
      if (key.upArrow) {
        setSelectedIndex((current) => (current === 0 ? n - 1 : current - 1));
      } else if (key.downArrow) {
        setSelectedIndex((current) => (current + 1) % n);
      } else if (key.return && !value.trim()) {
        quiz.submitChoice(selectedIndex);
      }
    },
    { isActive: active },
  );

  const submit = (raw: string) => {
    const low = raw.trim().toLowerCase();
    setValue('');
    if (!low) return;
    if (SKIP_WORDS.has(low)) return quiz.skip();
    if (STOP_WORDS.has(low)) return quiz.stop();
    const index = parseChoice(low, n);
    if (index === null) {
      notify(fill(text.choiceInvalid, { n, last: String.fromCharCode('a'.charCodeAt(0) + n - 1) }));
      return;
    }
    quiz.submitChoice(index);
  };

  return (
    <Box flexDirection="column" marginTop={1}>
      {question.choices.map((option, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: choices are static and never reordered; index is needed for stable selection
        <Text key={`choice-${index}-${option}`}>
          {index === selectedIndex ? '❯ ' : '  '}
          <Text color={index === selectedIndex ? PALETTE.accent : PALETTE.warn}>{index + 1}</Text>
          {'  '}
          <Text color={answerColor(question)} bold={index === selectedIndex}>
            {option}
          </Text>
        </Text>
      ))}
      <Text dimColor>{text.choiceHint}</Text>
      <QuizPrompt active={active} label={text.choiceLabel} value={value} onChange={setValue} onSubmit={submit} />
    </Box>
  );
}
