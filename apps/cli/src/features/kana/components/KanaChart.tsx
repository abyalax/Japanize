import { getBoundingClientRect, useOnPress, useOnRelease } from '@ink-tools/ink-mouse';
import type { kana } from '@japanize/core';
import { Box, type DOMElement, Text, useInput } from 'ink';
import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { buildKanaPages, shiftLine } from '../../../shared/lib/kanaChart.js';
import { PALETTE } from '../../../shared/lib/theme.js';
import { useViewport } from '../../../shell/ScrollViewport.js';
import { useServices } from '../../../shell/services.js';

/** Rows of the viewport taken by the title, group tabs, column header, hint, and margins. */
const CHROME_ROWS = 6;
const MIN_PAGE_SIZE = 5;
/** Geseran mouse (kolom) yang dianggap pindah halaman. */
const SWIPE_COLUMNS = 8;
/** Sisa jarak geser per frame, sebagai bagian dari lebar. */
const SLIDE_FRAMES = [0.6, 0.3, 0.1];
const FRAME_MS = 30;

const SCRIPT_LABEL: Record<kana.KanaScript, string> = {
  hiragana: 'Hiragana',
  katakana: 'Katakana',
};

export interface KanaChartProps {
  onClose: () => void;
  hideRomaji?: boolean;
}

/**
 * Animasi geser: mengembalikan offset kolom yang menyusut ke 0. Header memakai setengahnya sehingga
 * bergerak lebih lambat daripada baris (parallax).
 */
function useSlide(width: number): [offset: number, start: (dir: 1 | -1) => void] {
  const [slide, setSlide] = useState({ dir: 1, frame: SLIDE_FRAMES.length });
  useEffect(() => {
    if (slide.frame >= SLIDE_FRAMES.length) return;
    const timer = setTimeout(() => setSlide((s) => ({ ...s, frame: s.frame + 1 })), FRAME_MS);
    return () => clearTimeout(timer);
  }, [slide]);
  const offset = Math.round(slide.dir * width * (SLIDE_FRAMES[slide.frame] ?? 0));
  return [offset, (dir) => setSlide({ dir, frame: 0 })];
}

/** Geser dengan mouse: tekan lalu lepas di posisi kolom lain. */
function useSwipe(ref: React.RefObject<DOMElement | null>, onSwipe: (dir: 1 | -1) => void): void {
  const from = useRef<number | null>(null);
  useOnPress(ref, (event) => {
    from.current = event.x;
  });
  useOnRelease(ref, (event) => {
    const bounds = getBoundingClientRect(ref.current);
    const start = from.current;
    from.current = null;
    if (start === null || !bounds) return;
    // seret ke kiri = halaman berikutnya, seperti menggeser kartu
    if (Math.abs(event.x - start) >= SWIPE_COLUMNS) onSwipe(event.x < start ? 1 : -1);
  });
}

/**
 * Kana chart with romaji, one group per horizontal page. ←→ (or mouse drag / touchpad swipe) slides between
 * seion, dakuon, handakuon and youon; Tab switches hiragana/katakana; ↑↓ scroll; Esc closes.
 */
export function KanaChart({ onClose, hideRomaji = false }: KanaChartProps): React.JSX.Element {
  const { height: viewportHeight } = useViewport();
  const { contentWidth } = useServices();
  const width = Math.max(20, contentWidth - 2);
  const [script, setScript] = useState<kana.KanaScript>('hiragana');
  const [group, setGroup] = useState(0);
  const [offset, setOffset] = useState(0);
  const [shift, startSlide] = useSlide(width);
  const area = useRef<DOMElement>(null);

  const pages = useMemo(() => buildKanaPages(script, { showRomaji: !hideRomaji, width }), [script, hideRomaji, width]);
  const page = pages[Math.min(group, pages.length - 1)];
  const pageSize = Math.max(MIN_PAGE_SIZE, viewportHeight - CHROME_ROWS);
  const maxOffset = Math.max(0, page.rows.length - pageSize);
  const safeOffset = Math.min(offset, maxOffset);
  const visible = page.rows.slice(safeOffset, safeOffset + pageSize);

  const scrollBy = (delta: number) => setOffset(Math.min(Math.max(safeOffset + delta, 0), maxOffset));
  const turn = (dir: 1 | -1) => {
    const next = group + dir;
    if (next < 0 || next >= pages.length) return;
    setGroup(next);
    setOffset(0);
    startSlide(dir);
  };
  useSwipe(area, turn);

  useInput((_input, key) => {
    if (key.meta) return;
    if (key.escape) {
      onClose();
      return;
    }
    if (key.tab) {
      setScript((s) => (s === 'hiragana' ? 'katakana' : 'hiragana'));
      setOffset(0);
      return;
    }
    if (key.leftArrow) turn(-1);
    else if (key.rightArrow) turn(1);
    else if (key.upArrow) scrollBy(-1);
    else if (key.downArrow) scrollBy(1);
    else if (key.pageUp) scrollBy(-pageSize);
    else if (key.pageDown) scrollBy(pageSize);
  });

  return (
    <Box ref={area} flexDirection="column" paddingX={1}>
      <Text color={PALETTE.accent} bold>
        Kana Chart · {SCRIPT_LABEL[script]}
      </Text>
      <Box columnGap={3}>
        {pages.map((p) => (
          <Text key={p.title} bold={p === page} dimColor={p !== page} color={p === page ? PALETTE.accent : undefined}>
            {p === page ? '●' : '○'} {p.title}
          </Text>
        ))}
      </Box>
      <Box marginTop={1} flexDirection="column">
        <Text dimColor wrap="truncate-end">
          {shiftLine(page.header, Math.round(shift / 2)) || ' '}
        </Text>
        {visible.map((line, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: lines are from a slice and never reordered; index needed for stable rendering
          <Text key={`kana-line-${i}-${line}`} wrap="truncate-end">
            {shiftLine(line, shift) || ' '}
          </Text>
        ))}
      </Box>
      <Text dimColor>
        ←→/geser kelompok · Tab hiragana/katakana · Ctrl+R romaji {hideRomaji ? 'tersembunyi' : 'tampil'}
        {maxOffset > 0 ? ' · ↑↓ scroll' : ''} · Esc tutup
      </Text>
    </Box>
  );
}
