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

import { type Question, type QuizConfig, type QuizRun, type QuizStats, resultOk } from '@japanize/core';
import { type QuizOutcome, useQuiz } from '@japanize/hooks';
import { Box } from 'ink';
import type React from 'react';
import { useEffect, useState } from 'react';
import type { CliCtx } from '../../../commands/types.js';
import type { AudioService } from '../../../shared/lib/audio.js';
import { useScreenSummary } from '../../../shell/transcript.js';
import { QuizSummary, type SummaryChoice } from '../components/index.js';
import { QuizContent } from '../components/QuizContent';
import { QuizFeedback } from '../components/QuizFeedback';
import { QuizHeader } from '../components/QuizHeader';
import { useQuizAudio } from '../hooks/quiz/useQuizAudio';
import { useQuizControls } from '../hooks/quiz/useQuizControl';
import { useQuizKeyboard } from '../hooks/quiz/useQuizKeyboard';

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
  /** the shell palette has the keys, so the answer input loses focus */
  paletteOpen: boolean;
  /** true while questions remain */
  onActiveChange: (active: boolean) => void;
}

export function Quiz({
  questions,
  config,
  stats,
  onFinish,
  onExit,
  onRetry,
  ctx,
  audio,
  paletteOpen,
  onActiveChange,
}: QuizScreenProps): React.JSX.Element {
  const quiz = useQuiz({ questions, config, stats, onFinish });

  const [notice, setNotice] = useState<{
    position: number;
    text: string;
  } | null>(null);

  const [summaryChoice, setSummaryChoice] = useState<SummaryChoice>(null);

  useQuizControls(quiz, ctx, setNotice);
  useQuizAudio(quiz, audio);
  useScreenSummary([`${quiz.results.length}/${quiz.total} soal dijawab · ${quiz.results.filter(resultOk).length} benar`]);
  useEffect(() => onActiveChange(!quiz.finished), [quiz.finished, onActiveChange]);

  useQuizKeyboard({
    quiz,
    paletteOpen,
    summaryChoice,
    setSummaryChoice,
    onExit,
    onRetry,
  });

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
        <QuizContent quiz={quiz} config={config} notice={notice} active={!paletteOpen} setNotice={setNotice} />
      )}
    </Box>
  );
}
