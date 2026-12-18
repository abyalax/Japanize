/**
 * Statistik belajar (P1.5) dan dashboard lanjutan (P3.4): progres per pelajaran (P3.4.1),
 * ringkasan 7 hari (P3.4.2), kata paling lemah, dan riwayat sesi. Semua angka dihitung dari data
 * nyata; perhitungan murni ada di @japanize/core (lessonProgress, weeklySummary).
 */

import { lessonProgress, progressBar, weeklySummary } from '@japanize/core';
import type { ProgressState } from '@japanize/hooks';
import { type Card, DIRECTION_LABEL, MODE_LABEL } from '@japanize/shared';
import { Box, Text } from 'ink';
import type React from 'react';
import { useMemo } from 'react';
import { fmtDateTime, fmtNumber } from '../lib/format.js';
import { inkColors } from '../lib/theme.js';

const WEAK_LIMIT = 10;
const BAR_WIDTH = 20;

export interface StatsProps {
  progress: ProgressState;
  /** seluruh kata, untuk memetakan statistik ke kata yang masih ada */
  cards: readonly Card[];
}

function accuracyColor(accuracy: number): string {
  return accuracy >= 70 ? inkColors.ok : inkColors.warn;
}

/**
 * Stats screen with design system colors.
 * Based on docs/ui/cli-ui-design-systems.md
 */
export function Stats({ progress, cards }: StatsProps): React.JSX.Element {
  const { totals, sessions } = progress;
  const weak = useMemo(() => progress.weakCards(cards, WEAK_LIMIT), [progress, cards]);
  const lessons = useMemo(() => lessonProgress(cards, (key) => progress.stats.get(key)), [progress, cards]);
  const week = useMemo(
    () => weeklySummary(progress.recentAnswers, new Date(), 7, new Date().getTimezoneOffset()),
    [progress.recentAnswers],
  );

  if (totals.answers === 0 && sessions.length === 0) {
    return (
      <Box paddingX={1}>
        <Text dimColor>Belum ada statistik — kerjakan /quiz dulu.</Text>
      </Box>
    );
  }

  const peak = Math.max(1, ...week.days.map((d) => d.answers));

  return (
    <Box flexDirection="column" paddingX={1}>
      <Text bold color={inkColors.cyan}>
        {totals.sessions} sesi · {totals.answers} jawaban · akurasi {totals.accuracy.toFixed(0)}%
      </Text>

      <Box marginTop={1} flexDirection="column">
        <Text bold color={inkColors.cyan}>
          Progres per pelajaran
        </Text>
        {lessons.length === 0 && <Text dimColor>{'  '}Belum ada kata.</Text>}
        {lessons.map((l) => (
          <Text key={l.lesson}>
            {'  '}
            <Text color={inkColors.muted}>{`pel. ${String(l.lesson).padEnd(3)}`}</Text>
            <Text color={inkColors.cyan}>{progressBar(l.words ? l.started / l.words : 0, BAR_WIDTH)}</Text>
            <Text dimColor>{`  ${l.started}/${l.words} dikerjakan · ${l.mastered} dikuasai  `}</Text>
            {l.answers > 0 ? (
              <Text color={accuracyColor(l.accuracy)}>{`${l.accuracy.toFixed(0)}%`}</Text>
            ) : (
              <Text dimColor>–</Text>
            )}
          </Text>
        ))}
      </Box>

      <Box marginTop={1} flexDirection="column">
        <Text bold color={inkColors.cyan}>
          7 hari terakhir
        </Text>
        {week.days.map((d) => (
          <Text key={d.date}>
            {'  '}
            <Text dimColor>{d.date.slice(5)}</Text>
            <Text color={inkColors.cyan}>{`  ${progressBar(d.answers / peak, BAR_WIDTH)}`}</Text>
            <Text dimColor>{`  ${String(d.answers).padStart(3)} jawaban  `}</Text>
            {d.answers > 0 ? (
              <Text color={accuracyColor(d.accuracy)}>{`${d.accuracy.toFixed(0)}%`}</Text>
            ) : (
              <Text dimColor>–</Text>
            )}
            <Text dimColor>{`  skor ${fmtNumber(d.points)}`}</Text>
          </Text>
        ))}
        <Text dimColor>
          {`  ${week.activeDays}/7 hari aktif · ${week.answers} jawaban · akurasi ${week.accuracy.toFixed(0)}% · skor ${fmtNumber(week.points)}`}
        </Text>
      </Box>

      <Box marginTop={1} flexDirection="column">
        <Text bold color={inkColors.cyan}>
          Kata paling lemah
        </Text>
        <Box marginTop={1}>
          <Text dimColor>{'  P   Jepang           Indonesia                  Salah   Benar'}</Text>
          <Text dimColor>{` ${'\u2500'.repeat(70)}`}</Text>
        </Box>
        {weak.length === 0 ? (
          <Text dimColor>{'  '}Belum ada kata yang salah. Bagus!</Text>
        ) : (
          weak.map((w) => (
            <Text key={`${w.card.lesson}-${w.card.index}`}>
              {'  '}
              <Text color={inkColors.muted}>{w.card.lesson}</Text>
              <Text dimColor>{'  '}</Text>
              <Text color={inkColors.lavender}>{w.card.ja}</Text>
              <Text dimColor>{'  '}</Text>
              <Text color={inkColors.cyan}>{w.card.idn}</Text>
              <Text color={inkColors.err}>{`  ${w.wrong}       ${w.seen - w.wrong}`}</Text>
            </Text>
          ))
        )}
        {weak.length > 0 && <Text dimColor>{'  '}/quiz --weak melatih kata-kata ini.</Text>}
      </Box>

      <Box marginTop={1} flexDirection="column">
        <Text bold color={inkColors.cyan}>
          Sesi terakhir
        </Text>
        {sessions.length === 0 && <Text dimColor>{'  '}Belum ada sesi.</Text>}
        {sessions.map((s) => (
          <Text key={s.id}>
            {'  '}
            <Text dimColor>{fmtDateTime(s.startedAt)}</Text>
            {`  ${DIRECTION_LABEL[s.direction] ?? s.direction} · ${MODE_LABEL[s.mode] ?? s.mode} · pel. ${s.lessons}`}
            {s.summary && (
              <Text>
                {`  ·  ${s.summary.total} soal · `}
                <Text color={s.summary.accuracy >= 70 ? inkColors.ok : inkColors.warn}>{s.summary.accuracy.toFixed(0)}%</Text>
                {` · skor ${fmtNumber(s.summary.points)}`}
              </Text>
            )}
          </Text>
        ))}
      </Box>
    </Box>
  );
}
