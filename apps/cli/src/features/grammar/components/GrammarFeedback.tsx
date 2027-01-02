import type * as grammar from '@japanize/grammar';
import type { Verdict } from '@japanize/shared';
import { Box, Text } from 'ink';
import type React from 'react';
import { BackHint } from '../../../components/ui/BackHint';
import { PALETTE } from '../../../shared/lib/theme.js';
import { useCliText } from '../../../shell/useCliText.js';

export const VERDICT_COLOR: Record<Verdict, string> = {
  correct: PALETTE.ok,
  close: PALETTE.warn,
  wrong: PALETTE.err,
  skipped: PALETTE.muted,
};

export const VERDICT_COLOR_HEX: Record<Verdict, string> = {
  correct: PALETTE.ok,
  close: PALETTE.warn,
  wrong: PALETTE.err,
  skipped: PALETTE.muted,
};

const VERDICT_MARK: Record<Verdict, string> = {
  correct: '\u2713',
  close: '\u2248',
  wrong: '\u2717',
  skipped: '\u2013',
};

/**
 * Grammar feedback component with design system colors.
 * Based on docs/ui/cli-ui-design-systems.md
 * Umpan balik satu soal: verdict + pesan, dan kunci jawaban bila belum benar.
 */
export function GrammarFeedback({ attempt }: Readonly<{ attempt: grammar.GrammarAttempt }>): React.JSX.Element {
  const { grade, example } = attempt;
  const color = VERDICT_COLOR[grade.verdict];
  return (
    <Box flexDirection="column" marginTop={1}>
      <Text color={color}>
        {VERDICT_MARK[grade.verdict]} {grade.message}
      </Text>
      {grade.verdict === 'correct' ? (
        <Text dimColor>
          {example.ja} — {example.idn}
        </Text>
      ) : (
        <Text>
          Kunci: <Text color="green">{grade.expected}</Text>
        </Text>
      )}
    </Box>
  );
}

/**
 * Grammar summary component with design system colors.
 * Based on docs/ui/cli-ui-design-systems.md
 * Ringkasan akhir sesi, dipakai builder dan translation.
 */
export function GrammarSummary({
  summary,
  patternTitles,
}: Readonly<{
  summary: grammar.GrammarSessionSummary;
  patternTitles: Map<string, string>;
}>): React.JSX.Element {
  const ui = useCliText();
  return (
    <Box flexDirection="column" marginTop={1}>
      <Text bold color="blue">
        Sesi selesai
      </Text>
      <Text>
        Akurasi <Text bold>{summary.accuracy}%</Text> — <Text color="green">{summary.correct} benar</Text>,{' '}
        <Text color="yellow">
          {summary.close} {ui.tallyClose}
        </Text>
        ,{' '}
        <Text color="red">
          {summary.wrong} {ui.tallyWrong}
        </Text>
        ,{' '}
        <Text color="gray">
          {summary.skipped} {ui.tallySkipped}
        </Text>{' '}
        {ui.tallyOf} {summary.total} {ui.tallyQuestions}
      </Text>
      {summary.weakPatternIds.length > 0 && (
        <Box flexDirection="column" marginTop={1}>
          <Text>{ui.grammarReview}</Text>
          {summary.weakPatternIds.map((id) => (
            <Text key={id} color="yellow">
              {'  • '}
              {patternTitles.get(id) ?? id}
            </Text>
          ))}
        </Box>
      )}
      <Box marginTop={1}>
        <BackHint />
      </Box>
    </Box>
  );
}
