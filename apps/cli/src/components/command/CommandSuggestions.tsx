import type { Command } from '@japanize/shared';
import { Box, Text } from 'ink';
import type React from 'react';
import type { CliCtx } from '../../commands';
import { colors, PALETTE } from '../../shared/lib/theme';

export interface CommandSuggestionsProps {
  suggestions: Command<CliCtx>[];
  selectedIndex: number;
  scrollOffset: number;
}

export function CommandSuggestions({
  suggestions,
  selectedIndex,
  scrollOffset,
}: CommandSuggestionsProps): React.JSX.Element | null {
  if (suggestions.length === 0) return null;

  return (
    <Box flexDirection="column">
      <Box flexDirection="column" marginTop={1} paddingX={1}>
        {suggestions.slice(scrollOffset, scrollOffset + 10).map((cmd, index) => {
          const actualIndex = scrollOffset + index;

          return (
            <Box key={cmd.path.join(' ')}>
              <Text>
                <Text color={actualIndex === selectedIndex ? colors.foreground : PALETTE.muted}>
                  {actualIndex === selectedIndex ? '› ' : '  '}
                </Text>

                <Text bold color={PALETTE.gold}>
                  /{cmd.path.join(' ')}
                </Text>

                {cmd.aliases.length > 0 && (
                  <Text color={PALETTE.muted}>
                    {' ('}
                    {cmd.aliases.join(', ')}
                    {')'}
                  </Text>
                )}
              </Text>

              <Text dimColor> — {cmd.summary}</Text>
            </Box>
          );
        })}

        {suggestions.length > 5 && (
          <Text dimColor color={PALETTE.muted}>
            {scrollOffset > 0 && '▲ '}
            {scrollOffset + 5 < suggestions.length && '▼'}
            {` (${scrollOffset + 1}-${Math.min(scrollOffset + 5, suggestions.length)}/${suggestions.length})`}
          </Text>
        )}
      </Box>
    </Box>
  );
}
