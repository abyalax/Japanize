/** Peta belajar: daftar unit per level dengan status dan kursor. */
import type { RoadmapView, Step } from '@japanize/onboarding';
import { Box, Text } from 'ink';
import type React from 'react';
import { padTerminal, truncateTerminal } from '../../../../shared/lib/terminalText.js';
import { PALETTE } from '../../../../shared/lib/theme.js';
import { useCliText } from '../../../../shell/useCliText.js';
import { type RoadmapLine, statusIcon, unitLabel } from '../../lib/format.js';
import { Keys, Title } from './Shared.js';

const statusColor = (status: Step['status'], isNext: boolean): string | undefined => {
  if (isNext) return PALETTE.accent;
  if (status === 'passed') return PALETTE.ok;
  if (status === 'unavailable' || status === 'skipped') return PALETTE.muted;
  return undefined;
};

export function Roadmap({
  view,
  lines,
  cursor,
  top,
  size,
}: {
  view: RoadmapView;
  lines: RoadmapLine[];
  cursor: number;
  top: number;
  size: number;
}): React.JSX.Element {
  const text = useCliText();
  const visible = lines.slice(top, top + size);
  const modeText = view.strategy === 'interleaved' ? text.modeInterleaved : text.modeByTrack;
  return (
    <Box flexDirection="column">
      <Title title={text.roadmapTitle} right={`${text.modeLabel}: ${modeText}   ${text.switchKey}`} />
      <Text dimColor>{text.basics}</Text>
      <Box flexDirection="column" marginTop={1}>
        {top > 0 && <Text dimColor> ↑ …</Text>}
        {visible.map((line) => {
          if (line.kind === 'level') {
            return (
              <Text key={`l-${line.text}`} bold color={PALETTE.accent}>
                {` ${line.text}`}
                {line.right && <Text dimColor>{`   ${line.right}`}</Text>}
              </Text>
            );
          }
          if (line.kind === 'block') {
            return (
              <Text key={`b-${top}-${line.text}-${visible.indexOf(line)}`} bold>
                {` ${line.text}`}
              </Text>
            );
          }
          const { step } = line;
          const selected = line.index === cursor;
          const icon = statusIcon(step.isNext ? 'next' : step.status);
          return (
            <Text
              key={`r-${step.ref.track}-${step.ref.number}`}
              color={statusColor(step.status, step.isNext)}
              dimColor={!selected && step.status === 'unavailable'}
            >
              <Text color={PALETTE.accent}>{selected ? ' ❯' : '  '}</Text>
              {` ${icon} ${padTerminal(unitLabel(step.ref), 13)}`}
              <Text bold={selected}>{truncateTerminal(step.unit.title, 26)}</Text>
              <Text dimColor>{line.hint}</Text>
            </Text>
          );
        })}
        {top + size < lines.length && <Text dimColor> ↓ …</Text>}
      </Box>
      <Box marginTop={1} flexDirection="column">
        <Text dimColor>
          {statusIcon('passed')} lulus {statusIcon('next')} berikutnya {statusIcon('available')} tersedia{' '}
          {statusIcon('unavailable')} belum tersedia {statusIcon('skipped')} dilewati
        </Text>
        <Keys text={text.keysRoadmap} />
      </Box>
    </Box>
  );
}
