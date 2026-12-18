import type { Result } from '@japanize/core';
import type { QuizState } from '@japanize/hooks';
import type { QuizSessionSummary } from '@japanize/shared';
import { Box, Text } from 'ink';
import type React from 'react';
import { accuracyVerdict, fmtNumber, fmtSeconds } from '../../lib/format.js';
import { answerColor, promptColor, shownAnswer } from './colorUtils.js';
import { inkColors } from '../../lib/theme.js';

function Row({ label, children }: { label: string; children: React.ReactNode }): React.JSX.Element {
  return (
    <Box>
      <Box width={16}>
        <Text dimColor>{label}</Text>
      </Box>
      <Text>{children}</Text>
    </Box>
  );
}

export function Summary({ quiz, summary }: { quiz: QuizState; summary: QuizSessionSummary }): React.JSX.Element {
  const title = quiz.stopped && summary.total < quiz.total ? 'Quiz dihentikan' : 'Quiz selesai';
  const wrong = quiz.results.filter((r: Result) => r.verdict !== 'correct' && r.verdict !== 'close');
  const canRetry = wrong.length > 0;
  return (
    <Box flexDirection="column" marginTop={1}>
      <Box flexDirection="column" borderStyle="round" borderColor={inkColors.cyan} paddingX={2} paddingY={1} alignSelf="flex-start">
        <Text bold color={inkColors.cyan}>
          {title}
        </Text>
        <Box flexDirection="column" marginTop={1}>
          <Row label="Skor">
            <Text color={inkColors.cyan}>
              {fmtNumber(summary.points)} / {summary.total}
            </Text>
          </Row>
          <Row label="Akurasi">
            <Text color={summary.accuracy >= 70 ? inkColors.ok : inkColors.warn}>{summary.accuracy.toFixed(0)}%</Text>
          </Row>
          <Row label="Rincian">
            <Text color={inkColors.ok}>{summary.correct} benar</Text>
            {'  ·  '}
            <Text color={inkColors.warn}>{summary.close} hampir</Text>
            {'  ·  '}
            <Text color={inkColors.err}>{summary.wrong} salah</Text>
            {'  ·  '}
            <Text dimColor>{summary.skipped} lewat</Text>
          </Row>
          <Row label="Waktu">
            {fmtSeconds(summary.seconds)} (rata-rata {summary.average.toFixed(1)}s / soal)
          </Row>
          <Row label="Streak terbaik">{summary.bestStreak}</Row>
        </Box>
        <Box marginTop={1}>
          <Text dimColor>{accuracyVerdict(summary.accuracy)}</Text>
        </Box>
      </Box>

      {canRetry && (
        <Box flexDirection="column" marginTop={1}>
          <Text bold color={inkColors.cyan}>
            Kata yang perlu diulang
          </Text>
          <Box marginTop={1}>
            <Text dimColor>{'  Soal           Jawaban'}</Text>
            <Text dimColor>{` ${'\u2500'.repeat(60)}`}</Text>
          </Box>
          {wrong.map((r) => (
            <Text key={r.question.prompt}>
              {'  '}
              <Text color={promptColor(r.question)}>{r.question.prompt}</Text>
              <Text dimColor>{'  '}</Text>
              <Text color={answerColor(r.question)}>{shownAnswer(r.question)}</Text>
            </Text>
          ))}
        </Box>
      )}

      <Box marginTop={1}>
        <Text dimColor>
          {canRetry
            ? `Ulangi ${wrong.length} kata yang salah sekarang? [y/N] \u276F `
            : 'Enter atau Esc untuk kembali ke dashboard.'}
        </Text>
      </Box>
    </Box>
  );
}
