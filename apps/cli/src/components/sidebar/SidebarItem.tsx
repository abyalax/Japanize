import { useOnClick } from '@ink-tools/ink-mouse';
import { Box, type DOMElement, Text } from 'ink';
import { useRef } from 'react';
import { PALETTE } from '../../lib/theme';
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
  useOnClick(ref, onClick);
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
