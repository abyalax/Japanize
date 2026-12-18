import type { Question, QuizConfig } from '@japanize/core';
import type { QuizState } from '@japanize/hooks';
import { Box, Text } from 'ink';
import type React from 'react';
import { useState } from 'react';
import { AnchoredPrompt } from '../AnchoredPrompt.js';
import { answerColor, shownAnswer } from './colorUtils.js';
import { inkColors } from '../../lib/theme.js';

const STOP_WORDS = new Set(['/stop', '/quit', '/exit', '/q']);
const SKIP_WORDS = new Set(['/skip', '/s', 'skip']);
const HINT_WORDS = new Set(['?', '/hint', '/h']);
const QUIZ_HELP = 'Perintah quiz: ? atau /hint = petunjuk · /skip = lewati · /stop = hentikan (Esc juga menghentikan).';

interface AnswerInputProps {
  question: Question;
  mode: QuizConfig['mode'];
  quiz: QuizState;
  notify: (text: string) => void;
}

export function AnswerInput({ question, mode, quiz, notify }: AnswerInputProps): React.JSX.Element {
  const effective = mode === 'choice' && question.choices.length === 0 ? 'type' : mode;
  if (effective === 'choice') return <ChoiceInput question={question} quiz={quiz} notify={notify} />;
  if (effective === 'flash') return <FlashInput question={question} quiz={quiz} notify={notify} />;
  return <TypedInput question={question} quiz={quiz} notify={notify} />;
}

function Prompt({
  label,
  value,
  onChange,
  onSubmit,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  onSubmit: (v: string) => void;
}): React.JSX.Element {
  return <AnchoredPrompt prefix={`${label} \u276F `} value={value} onChange={onChange} onSubmit={onSubmit} statusBarOnly />;
}

type InputProps = Pick<AnswerInputProps, 'question' | 'quiz' | 'notify'>;

function TypedInput({ question, quiz, notify }: InputProps): React.JSX.Element {
  const [value, setValue] = useState('');
  const label = question.direction === 'id-ja' ? 'jawab (Jepang)' : 'jawab (Indonesia)';

  const submit = (raw: string) => {
    const text = raw.trim();
    setValue('');
    if (!text) return;
    const low = text.toLowerCase();
    if (HINT_WORDS.has(low)) {
      const hint = quiz.requestHint();
      notify(hint ? `hint: ${hint}` : 'hint dimatikan.');
    } else if (SKIP_WORDS.has(low)) quiz.skip();
    else if (STOP_WORDS.has(low)) quiz.stop();
    else if (low === '/help' || low === '/?') notify(QUIZ_HELP);
    else if (text.startsWith('/')) notify('Perintah quiz: /hint /skip /stop /help');
    else quiz.submit(text);
  };
  return <Prompt label={label} value={value} onChange={setValue} onSubmit={submit} />;
}

/** "3" or "c" -> 0-based index; null if out of range. */
export function parseChoice(raw: string, n: number): number | null {
  if (/^\d+$/.test(raw)) {
    const num = Number(raw);
    return num >= 1 && num <= n ? num - 1 : null;
  }
  if (raw.length === 1 && raw >= 'a' && raw < String.fromCharCode('a'.charCodeAt(0) + n)) {
    return raw.charCodeAt(0) - 'a'.charCodeAt(0);
  }
  return null;
}

function ChoiceInput({ question, quiz, notify }: InputProps): React.JSX.Element {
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
          <Text color={inkColors.warn}>{question.choices.indexOf(option) + 1}</Text>
          {'  '}
          <Text color={answerColor(question)}>{option}</Text>
        </Text>
      ))}
      <Prompt label="pilih" value={value} onChange={setValue} onSubmit={submit} />
    </Box>
  );
}

function FlashInput({ question, quiz, notify }: InputProps): React.JSX.Element {
  const [revealed, setRevealed] = useState(false);
  const [value, setValue] = useState('');

  const submit = (raw: string) => {
    const low = raw.trim().toLowerCase();
    setValue('');
    if (STOP_WORDS.has(low)) return quiz.stop();
    if (SKIP_WORDS.has(low)) return quiz.skip();
    if (!revealed) return setRevealed(true);
    if (['y', 'ya', '1'].includes(low)) return quiz.grade(true);
    if (['n', 't', 'tidak', '0'].includes(low)) return quiz.grade(false);
    notify('Ketik y (ingat) atau n (belum).');
  };

  return (
    <Box flexDirection="column" marginTop={1}>
      {revealed && (
        <Text>
          <Text dimColor>{'  jawaban: '}</Text>
          <Text color={answerColor(question)}>{shownAnswer(question)}</Text>
        </Text>
      )}
      <Prompt label={revealed ? 'ingat? (y/n)' : 'Enter = lihat jawaban'} value={value} onChange={setValue} onSubmit={submit} />
    </Box>
  );
}
