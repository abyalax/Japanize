/** Hasil sesi: skor, kata lemah, unit berikutnya, dan pilihan lanjut. */
import type { ResultView } from '@japanize/onboarding';
import { Box, Text } from 'ink';
import type React from 'react';
import { PALETTE } from '../../../../shared/lib/theme.js';
import { useCliText } from '../../../../shell/useCliText.js';
import type { MenuItem } from '../../controllers/menu.js';
import { percent, statusIcon, unitLabel } from '../../lib/format.js';
import { Keys, Menu } from './Shared.js';

const OUTCOME_LABEL = { passed: 'LULUS', failed: 'BELUM LULUS', incomplete: 'BELUM SELESAI' } as const;

export function Results({ view, cursor, items }: { view: ResultView; cursor: number; items: MenuItem[] }): React.JSX.Element {
  const text = useCliText();
  const label = unitLabel(view.ref);
  const color = view.outcome === 'passed' ? PALETTE.ok : view.outcome === 'failed' ? PALETTE.err : PALETTE.warn;
  const title =
    view.outcome === 'passed'
      ? `${label} selesai ✓`
      : view.outcome === 'failed'
        ? `${label} · percobaan ${view.attempt}`
        : `${label} · sesi dihentikan`;
  return (
    <Box flexDirection="column">
      <Box justifyContent="space-between">
        <Text bold>{title}</Text>
        <Text bold color={color}>
          {OUTCOME_LABEL[view.outcome]}
        </Text>
      </Box>
      <Box marginTop={1} flexDirection="column">
        <Text>
          {'  '}Skor {view.correct}/{view.total} · akurasi {percent(view.accuracy)}
          {view.outcome === 'passed' ? '' : ` · target ≥ ${percent(view.targetAccuracy)}`}
          {view.bestStreak !== undefined ? ` · streak terbaik ${view.bestStreak}` : ''}
        </Text>
        {view.outcome === 'incomplete' && (
          <Text color={PALETTE.warn}>
            {'  '}Sesi dihentikan sebelum semua soal terjawab, jadi tidak dihitung sebagai percobaan.
          </Text>
        )}
      </Box>
      {view.weak.length > 0 && (
        <Box marginTop={1}>
          <Text>
            {'  '}
            <Text dimColor>{view.outcome === 'passed' ? 'Perlu diulang   ' : 'Kata lemah   '}</Text>
            {view.weak.map((w, i) => (
              <Text key={w.label}>
                {i > 0 ? ' · ' : ''}
                <Text color={PALETTE.japanese}>{w.label}</Text>
                {w.gloss ? <Text dimColor>{`  (${w.gloss})`}</Text> : null}
              </Text>
            ))}
          </Text>
        </Box>
      )}
      {view.outcome === 'passed' && view.next && (
        <Box marginTop={1}>
          <Text>
            {'  '}
            <Text dimColor>{text.next} </Text>
            {statusIcon('next')} {unitLabel(view.next.ref)} · {view.next.unit.title}
          </Text>
        </Box>
      )}
      <Box marginTop={1}>
        <Menu items={items} cursor={cursor} />
      </Box>
      <Box marginTop={1}>
        <Keys text="↑↓ pilih    Enter pilih    Esc ke peta" />
      </Box>
    </Box>
  );
}
