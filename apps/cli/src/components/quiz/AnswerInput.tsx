import type { Question, QuizConfig } from '@japanize/core';
import type { QuizState } from '@japanize/hooks';
import { Box, Text, useInput } from 'ink';
import type React from 'react';
import { useState } from 'react';
import { HINT_WORDS, NO_WORDS, parseChoice, QUIZ_HELP, SKIP_WORDS, STOP_WORDS, YES_WORDS } from '../../lib/quiz.js';
import { PALETTE } from '../../lib/theme.js';
import { AnchoredPrompt } from '../AnchoredPrompt.js';
import { Confirmation } from '../Confirmation.js';
import { answerColor, shownAnswer } from './colorUtils.js';

export { parseChoice };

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
  return (
    <AnchoredPrompt
      prefix={`${label} \u276F `}
      value={value}
      onChange={onChange}
      onSubmit={onSubmit}
      statusBarOnly
      trailingLines={2}
    />
  );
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
      notify(hint ? `Hint: ${hint}` : 'Hint dimatikan.');
    } else if (SKIP_WORDS.has(low)) quiz.skip();
    else if (STOP_WORDS.has(low)) quiz.stop();
    else if (low === '/help' || low === '/?') notify(QUIZ_HELP);
    else if (text.startsWith('/')) notify('Perintah quiz: /hint /skip /stop /help');
    else quiz.submit(text);
  };
  return <Prompt label={label} value={value} onChange={setValue} onSubmit={submit} />;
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
          <Text color={PALETTE.warn}>{question.choices.indexOf(option) + 1}</Text>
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
  const [flashChoice, setFlashChoice] = useState<'yes' | 'no' | null>(null);

  const submit = (raw: string) => {
    const low = raw.trim().toLowerCase();
    setValue('');
    if (STOP_WORDS.has(low)) return quiz.stop();
    if (SKIP_WORDS.has(low)) return quiz.skip();
    if (!revealed) return setRevealed(true);
    if (YES_WORDS.has(low)) return quiz.grade(true);
    if (NO_WORDS.has(low)) return quiz.grade(false);
    notify('Ketik y (ingat) atau n (belum).');
  };

  // Handle keyboard input for flashcard confirmation
  useInput(
    (input, key) => {
      if (!revealed) return;
      const low = input.toLowerCase();

      // Arrow keys hanya untuk navigasi (highlight), tidak langsung submit
      // ArrowLeft → Yes, ArrowRight → No (reversed)
      if (key.leftArrow) setFlashChoice('yes');
      else if (key.rightArrow) setFlashChoice('no');
      // Y/N juga hanya untuk navigasi (highlight), tidak langsung submit
      else if (low === 'y' || low === 'yes') setFlashChoice('yes');
      else if (low === 'n' || low === 'no') setFlashChoice('no');
      // Enter untuk submit action berdasarkan pilihan yang disorot
      else if (key.return) {
        if (flashChoice === 'yes') quiz.grade(true);
        else if (flashChoice === 'no') quiz.grade(false);
        else quiz.grade(false); // Default to no
      }
    },
    { isActive: revealed },
  );

  return (
    <Box flexDirection="column" marginTop={1}>
      {revealed ? (
        <>
          <Text>
            <Text dimColor>{'  jawaban: '}</Text>
            <Text color={answerColor(question)}>{shownAnswer(question)}</Text>
          </Text>
          <Confirmation
            message="Ingat jawaban ini?"
            yesLabel="Ya"
            noLabel="Tidak"
            onYes={() => quiz.grade(true)}
            onNo={() => quiz.grade(false)}
            choice={flashChoice}
            isActive={false}
          />
        </>
      ) : (
        <Prompt label="Enter = lihat jawaban" value={value} onChange={setValue} onSubmit={submit} />
      )}
    </Box>
  );
}
