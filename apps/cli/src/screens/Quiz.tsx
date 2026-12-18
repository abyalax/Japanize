/**
 * Layar quiz (P1.4 Answer feedback): soal, input jawaban (ketik / pilihan ganda / flashcard),
 * verdict per soal, dan ringkasan akhir. Port dari kosakata/render/question.py + summary.py
 * dan loop interaktif di shell/commands/quiz.py. Logika sesi ada di useQuiz (@japanize/hooks).
 *
 * Design system: docs/ui/cli-ui-design-systems.md
 * - Japanese vocabulary: lavender (magenta)
 * - Indonesian translations: cyan
 * - Commands: gold (yellow)
 * - Primary accents: blue
 */

import type { Question, QuizConfig, QuizRun, QuizStats } from '@japanize/core';
import { type QuizOutcome, useQuiz } from '@japanize/hooks';
import { DIRECTION_LABEL, MODE_LABEL } from '@japanize/shared';
import { Box, Text, useInput } from 'ink';
import type React from 'react';
import { useState } from 'react';
import { AnswerInput, Feedback, QuestionView, QuizCommandPalette, Summary } from '../components/quiz/index.js';
import { type CliCtx, registry } from '../lib/commands.js';

export interface QuizScreenProps {
  questions: readonly Question[];
  config: QuizConfig;
  stats: QuizStats;
  /** dipanggil sekali saat sesi berakhir (simpan ke database, catat kata salah) */
  onFinish: (run: QuizRun, outcome: QuizOutcome) => void;
  onExit: () => void;
  /** ulangi kata yang salah dari ringkasan akhir */
  onRetry: (wrong: Question[]) => void;
  /** context untuk menjalankan perintah command palette */
  ctx: CliCtx;
}

export function Quiz({ questions, config, stats, onFinish, onExit, onRetry, ctx }: QuizScreenProps): React.JSX.Element {
  const quiz = useQuiz({ questions, config, stats, onFinish });
  const [notice, setNotice] = useState<{ position: number; text: string } | null>(null);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [commandValue, setCommandValue] = useState('/');

  useInput(
    (input, key) => {
      if (commandPaletteOpen) return;
      if (!quiz.finished) {
        if (key.escape) quiz.stop();
        if (input === '/' || input === ':') {
          setCommandPaletteOpen(true);
          return;
        }
        return;
      }
      const canRetry = quiz.wrongQuestions.length > 0;
      if (key.escape || input.toLowerCase() === 'n') onExit();
      else if (canRetry && (key.return || input.toLowerCase() === 'y')) onRetry(quiz.wrongQuestions);
      else if (key.return) onExit();
    },
    { isActive: !commandPaletteOpen },
  );

  const handleCommandSubmit = (line: string) => {
    setCommandPaletteOpen(false);
    setCommandValue('/');
    if (line.trim() === '/' || line.trim() === '') return;
    registry.dispatch(ctx, line).catch((err: Error) => setNotice({ position: quiz.position, text: `Error: ${err.message}` }));
  };

  const handleCommandCancel = () => {
    setCommandPaletteOpen(false);
    setCommandValue('/');
  };

  const current = quiz.current;
  const shownNotice = notice && notice.position === quiz.position ? notice.text : null;

  return (
    <Box flexDirection="column" paddingX={1} flexGrow={1}>
      <Text bold color="blue">
        Quiz{' '}
        <Text dimColor>
          — {DIRECTION_LABEL[config.direction]} · {MODE_LABEL[config.mode]} · {quiz.total} soal
        </Text>
      </Text>

      {quiz.last && <Feedback last={quiz.last} />}

      <QuizCommandPalette
        open={commandPaletteOpen}
        value={commandValue}
        onChange={setCommandValue}
        onSubmit={handleCommandSubmit}
        onCancel={handleCommandCancel}
      />

      {quiz.finished && quiz.summary ? (
        <Summary quiz={quiz} summary={quiz.summary} />
      ) : (
        current &&
        !commandPaletteOpen && (
          <Box flexDirection="column" marginTop={1} flexGrow={1}>
            <Text dimColor>
              {quiz.total} soal · {DIRECTION_LABEL[config.direction]} · pelajaran{' '}
              {config.lessons ? config.lessons.join(',') : 'semua'} · {MODE_LABEL[config.mode]}
            </Text>
            <Text dimColor>? hint /skip lewati /stop selesai /command buka command palette</Text>
            <QuestionView question={current} position={quiz.position} total={quiz.total} />
            {shownNotice && <Text color="yellow">{`  ${shownNotice}`}</Text>}
            {/* Spacer: jawaban selalu di bagian bawah area layar (lihat lib/layout.ts). */}
            <Box flexGrow={1} />
            <AnswerInput
              key={quiz.position}
              question={current}
              mode={config.mode}
              quiz={quiz}
              notify={(text) => setNotice({ position: quiz.position, text })}
            />
          </Box>
        )
      )}
    </Box>
  );
}
