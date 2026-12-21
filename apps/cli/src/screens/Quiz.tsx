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
import { Box } from 'ink';
import type React from 'react';
import { useState } from 'react';
import { type CliCtx, registry } from '../command';
import { QuizSummary, type SummaryChoice } from '../components/quiz/index.js';
import { QuizContent } from '../components/quiz/QuizContent';
import { QuizFeedback } from '../components/quiz/QuizFeedback';
import { QuizHeader } from '../components/quiz/QuizHeader';
import { useQuizAudio } from '../hooks/quiz/useQuizAudio';
import { useQuizControls } from '../hooks/quiz/useQuizControl';
import { useQuizKeyboard } from '../hooks/quiz/useQuizKeyboard';
import type { AudioService } from '../lib/audio.js';

export interface QuizScreenProps {
  questions: readonly Question[];
  config: QuizConfig;
  stats: QuizStats;
  /** dipanggil sekali saat sesi berakhir (simpan ke database, catat kata salah) */
  onFinish: (run: QuizRun, outcome: QuizOutcome) => void;
  onExit: () => void;
  /** ulangi kata yang salah dari ringkasan akhir */
  onRetry: (wrong: Question[]) => void;
  /** context untuk menjalankan perintah command PALETTE. */
  ctx: CliCtx;
  /** efek suara dan pelafalan (P3.1, P3.2) */
  audio: AudioService;
}

export function Quiz({ questions, config, stats, onFinish, onExit, onRetry, ctx, audio }: QuizScreenProps): React.JSX.Element {
  const quiz = useQuiz({ questions, config, stats, onFinish });

  const [notice, setNotice] = useState<{
    position: number;
    text: string;
  } | null>(null);

  const [commandpaletteOpen, setCommandpaletteOpen] = useState(false);
  const [commandValue, setCommandValue] = useState('/');
  const [summaryChoice, setSummaryChoice] = useState<SummaryChoice>(null);

  useQuizControls(quiz, ctx, setNotice);
  useQuizAudio(quiz, audio);

  useQuizKeyboard({
    quiz,
    commandpaletteOpen,
    summaryChoice,
    setSummaryChoice,
    setCommandpaletteOpen,
    onExit,
    onRetry,
  });

  const handleCommandSubmit = (line: string) => {
    setCommandpaletteOpen(false);
    setCommandValue('/');

    if (line.trim() === '/' || line.trim() === '') return;

    registry.dispatch(ctx, line).catch((err: Error) => {
      setNotice({
        position: quiz.position,
        text: `Error: ${err.message}`,
      });
    });
  };

  const handleCommandCancel = () => {
    setCommandpaletteOpen(false);
    setCommandValue('/');
  };

  return (
    <Box flexDirection="column" paddingX={1} flexGrow={1}>
      <QuizHeader quiz={quiz} config={config} />

      <QuizFeedback quiz={quiz} />

      {quiz.finished && quiz.summary ? (
        <QuizSummary
          summary={quiz.summary}
          quiz={quiz}
          choice={summaryChoice}
          onRetry={() => onRetry(quiz.wrongQuestions)}
          onExit={onExit}
        />
      ) : (
        <QuizContent
          quiz={quiz}
          config={config}
          notice={notice}
          commandpaletteOpen={commandpaletteOpen}
          commandValue={commandValue}
          onCommandChange={setCommandValue}
          onCommandSubmit={handleCommandSubmit}
          onCommandCancel={handleCommandCancel}
          setNotice={setNotice}
          ctx={ctx}
        />
      )}
    </Box>
  );
}
