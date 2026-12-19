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
import { useEffect, useState } from 'react';
import { type CliCtx, registry } from '../command';
import {
  AnimatedBar,
  AnimatedScore,
  AnswerInput,
  Feedback,
  QuestionView,
  QuizCommandPalette,
  StreakBurst,
  Summary,
  type SummaryChoice,
} from '../components/quiz/index.js';
import type { AudioService } from '../lib/audio.js';
import { PALETTE } from '../lib/theme.js';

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
  const [notice, setNotice] = useState<{ position: number; text: string } | null>(null);
  const [commandpaletteOpen, setCommandpaletteOpen] = useState(false);
  const [commandValue, setCommandValue] = useState('/');
  const [summaryChoice, setSummaryChoice] = useState<SummaryChoice>(null);

  // Update ctx.quiz controls to reference current quiz instance
  useEffect(() => {
    ctx.quiz.current = {
      hint: () => {
        const hint = quiz.requestHint();
        setNotice({
          position: quiz.position,
          text: hint ? `Hint: ${hint}` : 'Hint tidak tersedia untuk soal ini atau fitur hint dimatikan.',
        });
        return hint;
      },
      skip: () => quiz.skip(),
      stop: () => quiz.stop(),
      pause: () => quiz.pause(),
      resume: () => quiz.resume(),
      isQuizActive: () => !quiz.finished,
      isPaused: () => quiz.isPaused(),
    };
  }, [quiz, ctx.quiz]);

  // Setiap jawaban: efek benar/salah, lalu lafalkan kata (P3.1 + P3.2). `last` berganti tiap jawaban.
  useEffect(() => {
    if (!quiz.last) return;
    const { result } = quiz.last;
    audio.playSfx(result.verdict === 'wrong' || result.verdict === 'skipped' ? 'wrong' : 'correct');
    const card = result.question.cards[0];
    if (card) audio.speak(card);
  }, [quiz.last, audio]);

  useInput(
    (input, key) => {
      if (commandpaletteOpen) return;
      if (!quiz.finished) {
        if (key.escape) quiz.stop();
        if (input === '/' || input === ':') {
          setCommandpaletteOpen(true);
          return;
        }
        return;
      }
      if (key.escape) return onExit();
      const canRetry = quiz.wrongQuestions.length > 0;
      const low = input.toLowerCase();
      if (!canRetry) {
        if (key.return || low === 'n') onExit();
        return;
      }
      // y/N hanya menyorot pilihan; Enter menjalankannya. Tanpa pilihan, Enter = N (kembali).
      if (low === 'y' || low === 'n') setSummaryChoice(low);
      else if (key.return) {
        if (summaryChoice === 'y') onRetry(quiz.wrongQuestions);
        else onExit();
      }
    },
    { isActive: true },
  );

  const handleCommandSubmit = (line: string) => {
    setCommandpaletteOpen(false);
    setCommandValue('/');
    if (line.trim() === '/' || line.trim() === '') return;
    registry.dispatch(ctx, line).catch((err: Error) => setNotice({ position: quiz.position, text: `Error: ${err.message}` }));
  };

  const handleCommandCancel = () => {
    setCommandpaletteOpen(false);
    setCommandValue('/');
  };

  const current = quiz.current;
  const shownNotice = notice && notice.position === quiz.position ? notice.text : null;
  const label = quiz.current?.direction === 'id-ja' ? 'jawab (Jepang)' : 'jawab (Indonesia)';

  return (
    <Box flexDirection="column" paddingX={1} flexGrow={1}>
      <Text bold color={PALETTE.accent}>
        Quiz{' '}
        <Text dimColor>
          — {DIRECTION_LABEL[config.direction]} · {MODE_LABEL[config.mode]} · {quiz.total} soal
          {quiz.isPaused() && <Text color={PALETTE.warn}> (PAUSED)</Text>}
        </Text>
      </Text>

      <Box>
        <Text>{'  '}</Text>
        <AnimatedBar ratio={quiz.total ? (quiz.finished ? quiz.total : quiz.position - 1) / quiz.total : 0} />
        <Text dimColor>{`  ${quiz.finished ? quiz.total : quiz.position - 1}/${quiz.total}   `}</Text>
        <AnimatedScore value={quiz.points} />
      </Box>

      {quiz.last && <Feedback last={quiz.last} />}
      {quiz.streak > 0 && <StreakBurst streak={quiz.streak} />}

      {quiz.finished && quiz.summary ? (
        <Summary quiz={quiz} summary={quiz.summary} choice={summaryChoice} />
      ) : (
        current && (
          <Box flexDirection="column" marginTop={1} flexGrow={1}>
            <Text dimColor>
              {quiz.total} soal · {DIRECTION_LABEL[config.direction]} · pelajaran{' '}
              {config.lessons ? config.lessons.join(',') : 'semua'} · {MODE_LABEL[config.mode]}
            </Text>
            <Text dimColor>? /hint /skip /stop /pause (buka command pallete dengan /)</Text>
            {quiz.isPaused() && <Text color={PALETTE.warn}>Quiz di-pause. Gunakan /resume untuk melanjutkan.</Text>}
            <QuestionView question={current} position={quiz.position} total={quiz.total} />
            {shownNotice && <Text color={PALETTE.warn}>{`  ${shownNotice}`}</Text>}
            {/* Spacer: jawaban selalu di bagian bawah area layar (lihat lib/layout.ts). */}
            <Box flexGrow={1} />
            {commandpaletteOpen ? (
              <QuizCommandPalette
                label={label}
                open={commandpaletteOpen}
                value={commandValue}
                onChange={setCommandValue}
                onSubmit={handleCommandSubmit}
                onCancel={handleCommandCancel}
                ctx={ctx}
              />
            ) : (
              !quiz.isPaused() && (
                <AnswerInput
                  key={quiz.position}
                  question={current}
                  mode={config.mode}
                  quiz={quiz}
                  notify={(text) => setNotice({ position: quiz.position, text })}
                />
              )
            )}
          </Box>
        )
      )}
    </Box>
  );
}
