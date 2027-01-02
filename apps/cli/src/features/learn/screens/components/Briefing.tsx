/** Briefing unit sebelum sesi dimulai: isi, mode, target, dan status gate. */
import type { BriefingView } from '@japanize/onboarding';
import { Box, Text } from 'ink';
import type React from 'react';
import { PALETTE } from '../../../../shared/lib/theme.js';
import { useCliText } from '../../../../shell/useCliText.js';
import type { MenuItem } from '../../controllers/menu.js';
import { modeName, percent, unitLabel } from '../../lib/format.js';
import { Keys, Menu, Title } from './Shared.js';

export function Briefing({
  view,
  cursor,
  items,
  levelText,
}: {
  view: BriefingView;
  cursor: number;
  items: MenuItem[];
  levelText: string;
}): React.JSX.Element {
  const text = useCliText();
  const { step } = view;
  const row = (label: string, value: string) => (
    <Text>
      {'  '}
      <Text dimColor>{label.padEnd(10)}</Text>
      {value}
    </Text>
  );
  return (
    <Box flexDirection="column">
      <Title title={`${unitLabel(step.ref)} · ${step.unit.title}`} right={levelText} />
      <Box marginTop={1} flexDirection="column">
        {row(
          'Isi',
          `${step.unit.itemCount} ${step.ref.track === 'grammar' ? 'contoh kalimat' : step.ref.track === 'sentences' ? 'pola' : 'kata'}`,
        )}
        {row('Mode', modeName(view.mode))}
        {row('Target', `lulus bila akurasi ≥ ${percent(view.passAccuracy)} dari ${view.questions} soal`)}
        {row('Estimasi', `±${view.estMinutes} menit`)}
        {view.listening && row('Menyimak', `${view.listening.command} (pendamping, tidak dinilai)`)}
      </Box>
      {view.gate.verdict !== 'ok' && (
        <Box marginTop={1}>
          <Text color={view.canStart ? PALETTE.warn : PALETTE.err}>
            {view.gate.verdict === 'unavailable'
              ? '⚠ Unit ini belum tersedia (segera hadir).'
              : view.gate.verdict === 'blocked'
                ? '⚠ Terkunci: selesaikan unit sebelumnya dulu.'
                : '⚠ Belum waktunya: masih ada unit sebelumnya yang belum lulus. Tetap boleh dimulai.'}
          </Text>
        </Box>
      )}
      <Box marginTop={1}>
        <Text>
          {'  '}
          <Text dimColor>{text.tips} </Text>
          <Text dimColor>{text.tipsLine}</Text>
        </Text>
      </Box>
      <Box marginTop={1}>
        <Menu items={items} cursor={cursor} />
      </Box>
      <Box marginTop={1}>
        <Keys text={text.keysBriefing} />
      </Box>
    </Box>
  );
}
