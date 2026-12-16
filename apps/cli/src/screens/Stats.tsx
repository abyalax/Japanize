/** Statistik belajar (P1.5): total jawaban, kata lemah, riwayat sesi. */

import type { ProgressState } from '@japanize/hooks';
import { type Card, DIRECTION_LABEL, MODE_LABEL } from '@japanize/shared';
import { Box, Text } from 'ink';
import type React from 'react';
import { useMemo } from 'react';
import { fmtDateTime, fmtNumber } from '../lib/format.js';

const WEAK_LIMIT = 10;

export interface StatsProps {
  progress: ProgressState;
  /** seluruh kata, untuk memetakan statistik ke kata yang masih ada */
  cards: readonly Card[];
}

export function Stats({ progress, cards }: StatsProps): React.JSX.Element {
  const { totals, sessions } = progress;
  const weak = useMemo(() => progress.weakCards(cards, WEAK_LIMIT), [progress, cards]);

  if (totals.answers === 0 && sessions.length === 0) {
    return (
      <Box paddingX={1}>
        <Text dimColor>Belum ada statistik — kerjakan /quiz dulu.</Text>
      </Box>
    );
  }

  return (
    <Box flexDirection="column" paddingX={1}>
      <Text bold>Statistik</Text>
      <Text>
        {'  '}
        {totals.answers} jawaban · <Text color="green">{totals.correct} benar</Text> ·{' '}
        <Text color={totals.accuracy >= 70 ? 'green' : 'yellow'}>{totals.accuracy.toFixed(0)}%</Text> · {totals.sessions} sesi
      </Text>

      <Box marginTop={1} flexDirection="column">
        <Text bold color="magenta">
          Kata lemah
        </Text>
        {weak.length === 0 ? (
          <Text dimColor>{'  '}Belum ada kata yang salah. Bagus!</Text>
        ) : (
          weak.map((w) => (
            <Text key={`${w.card.lesson}-${w.card.index}`}>
              {'  '}
              <Text dimColor>P{w.card.lesson}</Text>
              {'  '}
              <Text color="yellow">{w.card.ja}</Text>
              <Text dimColor>{'  =  '}</Text>
              <Text color="cyan">{w.card.idn}</Text>
              <Text color="red">{`  salah ${w.wrong}/${w.seen}`}</Text>
            </Text>
          ))
        )}
        {weak.length > 0 && <Text dimColor>{'  '}/quiz --weak melatih kata-kata ini.</Text>}
      </Box>

      <Box marginTop={1} flexDirection="column">
        <Text bold color="magenta">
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
                <Text color={s.summary.accuracy >= 70 ? 'green' : 'yellow'}>{s.summary.accuracy.toFixed(0)}%</Text>
                {` · skor ${fmtNumber(s.summary.points)}`}
              </Text>
            )}
          </Text>
        ))}
      </Box>
    </Box>
  );
}
