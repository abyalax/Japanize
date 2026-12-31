import { Box, Text } from 'ink';
import type React from 'react';
import { PALETTE } from '../../../shared/lib/theme.js';

export function BuilderSuggestions({
  items,
  selectedIndex,
}: {
  items: readonly string[];
  selectedIndex: number;
}): React.JSX.Element | null {
  if (items.length === 0) return null;
  return (
    <Box flexDirection="column" marginTop={1} paddingX={1}>
      {items.map((item, index) => (
        <Text
          key={`${item}-${
            // biome-ignore lint/suspicious/noArrayIndexKey: <>
            index
          }`}
        >
          <Text color={index === selectedIndex ? PALETTE.foreground : PALETTE.muted}>
            {index === selectedIndex ? '› ' : '  '}
          </Text>
          <Text bold color={PALETTE.gold}>
            {item}
          </Text>
        </Text>
      ))}
    </Box>
  );
}
