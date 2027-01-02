import type * as grammar from '@japanize/grammar';
import type { GrammarPattern } from '@japanize/shared';
import { Box, Text } from 'ink';
import type React from 'react';
import { PALETTE } from '../../../shared/lib/theme.js';
import { useCliText } from '../../../shell/useCliText.js';
import { GrammarSummary } from './GrammarFeedback.js';

/** Building blocks shared by the grammar practice screens (/build, /translate) and /kalimat. */

export function NoExamples(): React.JSX.Element {
  const ui = useCliText();
  return (
    <Box paddingX={1}>
      <Text color={PALETTE.warn}>{ui.noExercises}</Text>
    </Box>
  );
}

/** End-of-session screen: screen title plus the grammar summary. */
export function GrammarSessionSummary({
  title,
  patterns,
  summary,
}: Readonly<{
  title: string;
  patterns: GrammarPattern[];
  summary: grammar.GrammarSessionSummary;
}>): React.JSX.Element {
  const titles = new Map(patterns.map((p) => [p.id, p.title] as const));
  return (
    <Box flexDirection="column" paddingX={1}>
      <Text bold color={PALETTE.accent}>
        {title}
      </Text>
      <GrammarSummary summary={summary} patternTitles={titles} />
    </Box>
  );
}

/** "<title> 2/5 — <pattern title>" heading of a question screen. */
export function ExerciseHeader({
  title,
  index,
  total,
  patternTitle,
}: Readonly<{ title: string; index: number; total: number; patternTitle?: string }>): React.JSX.Element {
  return (
    <Text bold color={PALETTE.accent}>
      {title}{' '}
      <Text dimColor>
        {index + 1}/{total}
      </Text>
      {patternTitle && <Text dimColor> — {patternTitle}</Text>}
    </Text>
  );
}

export function TranslatePrompt({ prompt }: Readonly<{ prompt: string }>): React.JSX.Element {
  return (
    <Box marginTop={1}>
      <Text>
        Terjemahkan: <Text bold>{prompt}</Text>
      </Text>
    </Box>
  );
}

/** "Jawabanmu: ..." line shown above the feedback of a typed answer. */
export function AnswerEcho({ given }: Readonly<{ given: string }>): React.JSX.Element {
  return (
    <Box marginTop={1}>
      <Text>
        Jawabanmu: <Text bold>{given || '(kosong)'}</Text>
      </Text>
    </Box>
  );
}
