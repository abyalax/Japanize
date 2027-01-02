/** Komponen bersama layar belajar: judul, menu, dan baris petunjuk tombol. */
import { Box, Text } from 'ink';
import type React from 'react';
import { PALETTE } from '../../../../shared/lib/theme';
import type { MenuItem } from '../../controllers/menu';

export function Title({ title, right }: { title: string; right?: string }): React.JSX.Element {
  return (
    <Box justifyContent="space-between">
      <Text bold color={PALETTE.accent}>
        {title}
      </Text>
      {right && <Text dimColor>{right}</Text>}
    </Box>
  );
}

export function Menu({ items, cursor }: { items: readonly MenuItem[]; cursor: number }): React.JSX.Element {
  const width = Math.max(0, ...items.map((i) => i.label.length)) + 2;
  return (
    <Box flexDirection="column">
      {items.map((item, i) => {
        const selected = i === cursor;
        return (
          <Text key={item.key} dimColor={item.dim && !selected}>
            <Text color={PALETTE.accent}>{selected ? '❯ ' : '  '}</Text>
            <Text bold={selected}>{item.label.padEnd(width)}</Text>
            {item.hint && <Text dimColor>{item.hint}</Text>}
          </Text>
        );
      })}
    </Box>
  );
}

export const Keys = ({ text }: { text: string }): React.JSX.Element => <Text dimColor>{text}</Text>;

export function MenuWithKeys({
  items,
  cursor,
  keysText,
}: {
  items: readonly MenuItem[];
  cursor: number;
  keysText: string;
}): React.JSX.Element {
  return (
    <Box flexDirection="column">
      <Box marginTop={1}>
        <Menu items={items} cursor={cursor} />
      </Box>
      <Box marginTop={1}>
        <Keys text={keysText} />
      </Box>
    </Box>
  );
}
