import { getBoundingClientRect, useOnClick } from '@ink-tools/ink-mouse';
import { Box, type DOMElement, Text } from 'ink';
import { useRef } from 'react';
import { PALETTE } from '../../../shared/lib/theme';
import type { SidebarEntry } from './RightSidebar';

/** One clickable sidebar row. The Box ref gives ink-mouse the bounds used for hit testing. */
export function SidebarItem({
  item,
  selected,
  active,
  compact,
  onClick,
}: {
  item: SidebarEntry;
  selected: boolean;
  active: boolean;
  compact: boolean;
  onClick: () => void;
}) {
  const ref = useRef<DOMElement>(null);
  useOnClick(ref, (event) => {
    // ink-mouse treats right/bottom as inside, so a 1-row item would also catch clicks on the row below it.
    const rect = getBoundingClientRect(ref.current);
    if (rect && event.x < rect.right && event.y < rect.bottom) onClick();
  });
  return (
    <Box ref={ref}>
      <Text
        color={active ? PALETTE.accent : selected ? PALETTE.foreground : PALETTE.muted}
        bold={active || selected}
        wrap="truncate-end"
      >
        {selected ? '› ' : '  '}
        {compact ? item.compact : item.label}
        {active ? ' •' : ''}
      </Text>
    </Box>
  );
}
