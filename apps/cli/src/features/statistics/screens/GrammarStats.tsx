import { MISTAKE_KIND_LABEL, patternErrorRate } from '@japanize/core';
import type { DB } from '@japanize/database';
import { useGrammarStats } from '@japanize/hooks';
import { fill } from '@japanize/i18n';
import { GRAMMAR_EXERCISE_LABEL, type GrammarMistakeKind, type GrammarPattern } from '@japanize/shared';
import { Box, Text } from 'ink';
import type React from 'react';
import { useMemo } from 'react';
import { BackHint } from '../../../components/ui/BackHint';
import { createGrammarStatsRepository } from '../../../shared/lib/repositories';
import { PALETTE } from '../../../shared/lib/theme';
import { useCliText } from '../../../shell/useCliText.js';

export interface GrammarStatsProps {
  db: DB;
  patterns: GrammarPattern[];
}

/**
 * Grammar Stats screen with design system colors.
 * Based on docs/ui/cli-ui-design-systems.md
 * P2.4 — statistik per pola (terlemah dulu) dan ringkasan kesalahan.
 */
export function GrammarStats({ db, patterns }: GrammarStatsProps): React.JSX.Element {
  const ui = useCliText();
  const repository = useMemo(() => createGrammarStatsRepository(db), [db]);
  const { stats, mistakes, recent } = useGrammarStats(repository, patterns);
  const titles = new Map(patterns.map((p) => [p.id, p.title] as const));
  const attempted = stats.filter((s) => s.seen > 0);

  return (
    <Box flexDirection="column" paddingX={1}>
      <Text bold color={PALETTE.accent}>
        Statistik grammar
      </Text>

      {attempted.length === 0 ? (
        <Box marginTop={1}>
          <Text dimColor>{ui.noPractice}</Text>
        </Box>
      ) : (
        <Box marginTop={1} flexDirection="column">
          <Text dimColor>{ui.weakestFirst}</Text>
          {attempted.map((s) => {
            const acc = Math.round((1 - patternErrorRate(s)) * 100);
            const color = acc >= 80 ? PALETTE.ok : acc >= 50 ? PALETTE.warn : PALETTE.err;
            return (
              <Text key={s.patternId}>
                <Text color={color}>{String(acc).padStart(3)}%</Text> {s.correct}/{s.seen}
                {'  '}
                {titles.get(s.patternId) ?? s.patternId}
              </Text>
            );
          })}
          {stats.length > attempted.length && <Text dimColor>{fill(ui.untried, { n: stats.length - attempted.length })}</Text>}
        </Box>
      )}

      {mistakes.total > 0 && (
        <Box marginTop={1} flexDirection="column">
          <Text dimColor>Kesalahan ({mistakes.total}):</Text>
          <Text>
            {(Object.entries(mistakes.byKind) as [GrammarMistakeKind, number][])
              .sort((a, b) => b[1] - a[1])
              .map(([kind, n]) => `${MISTAKE_KIND_LABEL[kind]} ${n}`)
              .join(' · ')}
          </Text>
          <Box marginTop={1} flexDirection="column">
            <Text dimColor>{ui.lastLabel}</Text>
            {recent.map((m) => (
              <Text key={m.id}>
                <Text color={PALETTE.err}>{'\u2717 '}</Text>
                <Text dimColor>[{GRAMMAR_EXERCISE_LABEL[m.exercise]}] </Text>
                {m.givenText || '(dilewati)'} <Text dimColor>→</Text> <Text color={PALETTE.ok}>{m.expectedText}</Text>
              </Text>
            ))}
          </Box>
        </Box>
      )}

      <Box marginTop={1}>
        <BackHint />
      </Box>
    </Box>
  );
}
