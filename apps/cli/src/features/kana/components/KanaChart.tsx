import type { kana } from '@japanize/core';
import { Box, Text, useInput } from 'ink';
import type React from 'react';
import { useMemo, useState } from 'react';
import { buildKanaLines } from '../../../shared/lib/kanaChart.js';
import { PALETTE } from '../../../shared/lib/theme.js';
import { useViewport } from '../../../shell/ScrollViewport.js';

/** Rows of the viewport taken by the title, hint, and margins around the chart. */
const CHROME_ROWS = 4;
const MIN_PAGE_SIZE = 5;

const SCRIPT_LABEL: Record<kana.KanaScript, string> = {
  hiragana: 'Hiragana',
  katakana: 'Katakana',
};

export interface KanaChartProps {
  onClose: () => void;
  hideRomaji?: boolean;
}

/** Kana chart with romaji. Tab switches hiragana/katakana, Up/Down and PageUp/PageDown scroll, Esc closes. */
export function KanaChart({ onClose, hideRomaji = false }: KanaChartProps): React.JSX.Element {
  const { height: viewportHeight } = useViewport();
  const [script, setScript] = useState<kana.KanaScript>('hiragana');
  const [offset, setOffset] = useState(0);

  const lines = useMemo(() => buildKanaLines(script, { showRomaji: !hideRomaji }), [script, hideRomaji]);
  const pageSize = Math.max(MIN_PAGE_SIZE, viewportHeight - CHROME_ROWS);
  const maxOffset = Math.max(0, lines.length - pageSize);
  const safeOffset = Math.min(offset, maxOffset);
  const visible = lines.slice(safeOffset, safeOffset + pageSize);

  const scrollBy = (delta: number) => setOffset(Math.min(Math.max(safeOffset + delta, 0), maxOffset));

  useInput((_input, key) => {
    if (key.escape) {
      onClose();
      return;
    }
    if (key.tab) {
      setScript((s) => (s === 'hiragana' ? 'katakana' : 'hiragana'));
      setOffset(0);
      return;
    }
    if (key.upArrow) scrollBy(-1);
    else if (key.downArrow) scrollBy(1);
    else if (key.pageUp) scrollBy(-pageSize);
    else if (key.pageDown) scrollBy(pageSize);
  });

  const first = lines.length === 0 ? 0 : safeOffset + 1;
  const last = Math.min(safeOffset + pageSize, lines.length);

  return (
    <Box flexDirection="column" paddingX={1}>
      <Text color={PALETTE.accent} bold>
        Kana Chart · {SCRIPT_LABEL[script]}
      </Text>
      <Text dimColor>
        Tab hiragana/katakana · Ctrl+R romaji {hideRomaji ? 'tersembunyi' : 'tampil'} · ↑↓ scroll · Esc tutup · baris {first}-
        {last} dari {lines.length}
      </Text>
      <Box flexDirection="column" marginTop={1}>
        {visible.map((line, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: lines are from a slice and never reordered; index needed for stable rendering
          <Text key={`kana-line-${i}-${line}`}>{line.length > 0 ? line : ' '}</Text>
        ))}
      </Box>
    </Box>
  );
}
