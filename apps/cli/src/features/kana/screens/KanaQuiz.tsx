import { type kana, kanaQuiz } from '@japanize/core';
import { Box, Text, useInput } from 'ink';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { TextInput } from '../../../components/ui/input/TextInput.js';
import { PALETTE } from '../../../shared/lib/theme.js';
import { useCliText } from '../../../shell/useCliText.js';

/** Number of questions per run. */
const QUESTIONS = 10;

type Scope = 'semua' | 'hiragana' | 'katakana';
const NEXT_SCOPE: Record<Scope, Scope> = { semua: 'hiragana', hiragana: 'katakana', katakana: 'semua' };
const SCOPE_FILTER: Record<Scope, kana.KanaScript | undefined> = {
  semua: undefined,
  hiragana: 'hiragana',
  katakana: 'katakana',
};

type Phase = 'asking' | 'feedback' | 'done';

interface Session {
  questions: kana.KanaEntry[];
  index: number;
  answers: kanaQuiz.KanaAnswer[];
  phase: Phase;
}

function newSession(scope: Scope): Session {
  const pool = kanaQuiz.quizPool({ script: SCOPE_FILTER[scope] });
  return { questions: kanaQuiz.pickQuestions(pool, QUESTIONS), index: 0, answers: [], phase: 'asking' };
}

export interface KanaQuizProps {
  hideRomaji: boolean;
  onClose: () => void;
  setInputFocused: (focused: boolean) => void;
}

/**
 * Kana quiz: a kana is shown and the user types its romaji (or the kana).
 * Enter submits and then continues, Tab changes the scope, Esc ends the run, Enter on the summary starts again.
 * With romaji hidden (Ctrl+R), feedback shows the kana instead of the romaji.
 */
export function KanaQuiz({ hideRomaji, onClose, setInputFocused }: KanaQuizProps): React.JSX.Element {
  const text = useCliText();
  const [scope, setScope] = useState<Scope>('semua');
  const [session, setSession] = useState<Session>(() => newSession('semua'));
  const [value, setValue] = useState('');

  useEffect(() => {
    setInputFocused(true);
    return () => setInputFocused(false);
  }, [setInputFocused]);

  const current = session.questions[session.index];
  const summary = useMemo(() => kanaQuiz.summarize(session.answers), [session.answers]);
  const lastAnswer = session.answers[session.answers.length - 1];

  const restart = (nextScope: Scope) => {
    setScope(nextScope);
    setSession(newSession(nextScope));
    setValue('');
  };

  const submit = () => {
    if (session.phase === 'asking') {
      if (!current || !value.trim()) return;
      const correct = kanaQuiz.isCorrect(current, value);
      setSession((s) => ({ ...s, phase: 'feedback', answers: [...s.answers, { entry: current, typed: value, correct }] }));
      return;
    }
    if (session.phase === 'feedback') {
      const next = session.index + 1;
      setValue('');
      setSession((s) => ({ ...s, index: next, phase: next >= s.questions.length ? 'done' : 'asking' }));
      return;
    }
    restart(scope);
  };

  useInput((_input, key) => {
    if (key.escape) {
      if (session.phase === 'done') onClose();
      else setSession((s) => ({ ...s, phase: 'done' }));
      return;
    }
    if (key.tab && session.phase !== 'feedback') restart(NEXT_SCOPE[scope]);
  });

  if (session.phase === 'done') {
    return (
      <Box flexDirection="column" paddingX={1}>
        <Text color={PALETTE.accent} bold>
          Kuis Kana selesai
        </Text>
        <Text>
          Benar {summary.correct} dari {summary.total} ({summary.percent}%)
        </Text>
        <Text dimColor>{text.retry}</Text>
        <TextInput value="" onChange={() => {}} onSubmit={submit} />
      </Box>
    );
  }

  const feedbackText = (() => {
    if (session.phase !== 'feedback' || !lastAnswer) return '';
    if (lastAnswer.correct) return 'Benar!';
    return hideRomaji ? `Salah. Kana: ${lastAnswer.entry.kana}` : `Salah. Jawaban: ${lastAnswer.entry.romaji}`;
  })();

  return (
    <Box flexDirection="column" paddingX={1}>
      <Text color={PALETTE.accent} bold>
        Kuis Kana · cakupan {scope} · soal {Math.min(session.index + 1, session.questions.length)}/{session.questions.length}
      </Text>
      <Text dimColor>
        Enter kirim · Tab cakupan · Esc selesai · skor {summary.correct}/{summary.total}
      </Text>
      <Box marginTop={1} justifyContent="center">
        <Text bold color={PALETTE.accent}>
          {current?.kana ?? ''}
        </Text>
      </Box>
      <Box marginTop={1} justifyContent="center">
        <Text>{feedbackText || ' '}</Text>
      </Box>
      <Box marginTop={1}>
        <Text color={PALETTE.accent}>{text.answerPrompt}</Text>
        <TextInput
          value={value}
          onChange={(v) => {
            if (session.phase === 'asking') setValue(v);
          }}
          onSubmit={submit}
        />
      </Box>
    </Box>
  );
}
