/** Tampilan riwayat sesi quiz saja (tanpa statistik lain). */

import type { DB } from '@japanize/database';
import { getRecentSessions } from '@japanize/database';
import { fill, type Locale, SCREEN_TEXT } from '@japanize/i18n';
import { DIRECTION_LABEL, MODE_LABEL } from '@japanize/shared';
import { Box, Text } from 'ink';
import type React from 'react';
import { fmtDateTime, fmtNumber } from '../../shared/lib/format.js';
import { PALETTE } from '../../shared/lib/theme.js';

export interface HistoryProps {
  db: DB;
  limit: number;
  locale: Locale;
}

/**
 * History screen with design system colors.
 * Based on docs/ui/cli-ui-design-systems.md
 */
export function History({ db, limit, locale }: HistoryProps): React.JSX.Element {
  const text = SCREEN_TEXT[locale];
  const sessions = getRecentSessions(db, limit);

  if (sessions.length === 0) {
    return (
      <Box paddingX={1}>
        <Text dimColor>{text.historyEmpty}</Text>
      </Box>
    );
  }

  return (
    <Box flexDirection="column" paddingX={1}>
      <Text bold color={PALETTE.accent}>
        {fill(text.historyTitle, { n: limit })}
      </Text>
      {sessions.map((s) => (
        <Text key={s.id}>
          {'  '}
          <Text dimColor>{fmtDateTime(s.startedAt)}</Text>
          {`  ${DIRECTION_LABEL[s.direction] ?? s.direction} · ${MODE_LABEL[s.mode] ?? s.mode} · ${text.lessonShort} ${s.lessons}`}
          {s.summary && (
            <Text>
              {`  ·  ${s.summary.total} ${text.questions} · `}
              <Text color={s.summary.accuracy >= 70 ? PALETTE.ok : PALETTE.warn}>{s.summary.accuracy.toFixed(0)}%</Text>
              {` · ${text.score} ${fmtNumber(s.summary.points)}`}
            </Text>
          )}
        </Text>
      ))}
    </Box>
  );
}
