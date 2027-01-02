import { fill } from '@japanize/i18n';
import type { DashboardView } from '@japanize/onboarding';
import { Box, Text } from 'ink';
import type React from 'react';
import { PALETTE } from '../../../shared/lib/theme.js';
import { useCliText } from '../../../shell/useCliText.js';
import { bar, percent, statusIcon, trackLabel, unitLabel } from '../../learn/lib/format.js';

/** Kartu "Langkah berikutnya" + progres per track di dashboard (docs/onboarding 5.2). */
export function NextStepCard({ view, narrow = false }: { view: DashboardView; narrow?: boolean }): React.JSX.Element | null {
  const ui = useCliText();
  if (view.empty) return null;
  const { next } = view;
  return (
    <Box flexDirection="column" marginTop={1}>
      <Box
        flexDirection="column"
        borderStyle="bold"
        borderColor={PALETTE.accent}
        borderRight={false}
        borderTop={false}
        borderBottom={false}
        paddingLeft={1}
      >
        <Text bold color={PALETTE.accent}>
          {ui.nextStepTitle}
        </Text>
        {next ? (
          <>
            <Text>
              <Text color={PALETTE.ok}>{statusIcon('next')} </Text>
              <Text bold>{unitLabel(next.step.ref)}</Text> · {next.step.unit.title}
            </Text>
            <Text dimColor>
              {fill(ui.nextStepMeta, { q: next.questions, m: next.estMinutes, p: percent(next.passAccuracy) })}
            </Text>
            <Text>
              <Text color={PALETTE.warn}>Enter</Text> {ui.nextStart}
              {'    '}
              <Text color={PALETTE.warn}>/path</Text> {ui.nextMap}
            </Text>
          </>
        ) : (
          <Text color={PALETTE.ok}>{ui.nextAllDone}</Text>
        )}
      </Box>
      {!narrow && (
        <Box flexDirection="column" marginTop={1}>
          {view.progress.map((p, i) => (
            <Text key={p.track}>
              <Text dimColor>{i === 0 ? 'Progres   ' : '          '}</Text>
              {trackLabel(p.track).padEnd(10)}
              <Text dimColor>{`${p.passed}/${p.total}`.padEnd(6)}</Text>
              <Text color={PALETTE.ok}>{bar(p.passed, p.total)}</Text>
            </Text>
          ))}
        </Box>
      )}
    </Box>
  );
}
