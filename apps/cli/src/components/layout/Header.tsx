/**
 * Header component showing application identity and current working context
 * Layout matches the japanize CLI design: logo slot on the left (~1/4 width)
 * and vertical status labels on the right inside a single rounded box.
 */

import { detectLocale, SHELL, systemLanguages } from '@japanize/i18n';
import { DIRECTION_LABEL, MODE_LABEL, type Settings } from '@japanize/shared';
import { Box, Text } from 'ink';
import Gradient from 'ink-gradient';
import type React from 'react';
import { useEffect, useState } from 'react';
import { PALETTE } from '../../shared/lib/theme';

export interface HeaderProps {
  dataDir: string | null;
  cardCount: number;
  lessonCount: number;
  settings?: Settings;
  /** one line: name, level and time */
  compact?: boolean;
}

/** One labelled header line. It truncates instead of wrapping, so the header height is fixed. */
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Box>
      <Box width={11} flexShrink={0}>
        <Text color={PALETTE.muted}>{label}</Text>
      </Box>
      <Text wrap="truncate-end">
        <Text color={PALETTE.muted}>: </Text>
        {children}
      </Text>
    </Box>
  );
}

const clock = () => new Date().toTimeString().slice(0, 5);

function CompactHeader() {
  const [time, setTime] = useState(clock);
  useEffect(() => {
    // Same string within a minute, so React skips the re-render.
    const interval = setInterval(() => setTime(clock()), 1000);
    return () => clearInterval(interval);
  }, []);
  return (
    <Box paddingX={1} justifyContent="space-between">
      <Text>
        和習 <Text color={PALETTE.accent}>japanize</Text>
      </Text>
      <Text color={PALETTE.muted}>N5 · {time}</Text>
    </Box>
  );
}

export function Header({ compact, ...props }: HeaderProps): React.JSX.Element {
  return compact ? <CompactHeader /> : <FullHeader {...props} />;
}

function FullHeader({ dataDir, cardCount, lessonCount, settings }: HeaderProps): React.JSX.Element {
  const direction = settings?.direction ?? 'meaning-ja';
  const mode = settings?.mode ?? 'type';
  const lessons = settings?.lessons ?? 'all';
  const text = SHELL[settings?.locale ?? detectLocale(systemLanguages())].header;
  const resolvedDataDir = dataDir || settings?.dataDir;

  return (
    <Box flexDirection="row" borderStyle="round" borderColor={PALETTE.accent} paddingX={2} paddingY={0} alignItems="center">
      {/* Vertical divider between logo and status labels */}
      <Box
        borderStyle="single"
        borderTop={false}
        borderBottom={false}
        borderRight={false}
        borderLeft={false}
        paddingLeft={2}
        flexGrow={1}
        flexDirection="column"
      >
        <Box justifyContent="space-between">
          <Box gap={1}>
            <Gradient colors={[PALETTE.gradientStart, PALETTE.white, PALETTE.gradientEnd]}>
              <Text color="white">和習</Text>
            </Gradient>
            <Text color={PALETTE.accent}>japanize</Text>
          </Box>
          <Text color={PALETTE.muted}>v0.1.0</Text>
        </Box>

        <Field label={text.mode}>
          <Text color={PALETTE.accent}>Hiragana</Text>
          <Text color={PALETTE.muted}>{' & '}</Text>
          <Text color={PALETTE.accent}>Katakana</Text>
        </Field>
        <Field label={text.dataset}>
          <Text color={PALETTE.accent}>{lessons === 'all' ? text.all : lessons}</Text>
          <Text color={PALETTE.muted}>
            {' '}
            ({lessonCount} {text.lessons}, {cardCount} {text.words} · {resolvedDataDir})
          </Text>
        </Field>
        <Field label={text.level}>
          <Text color={PALETTE.accent}>JLPT N5</Text>
        </Field>
        <Field label={text.input}>
          <Text color={PALETTE.accent}>{MODE_LABEL[mode]}</Text>
          <Text color={PALETTE.muted}> · {DIRECTION_LABEL[direction]}</Text>
        </Field>
      </Box>
    </Box>
  );
}
