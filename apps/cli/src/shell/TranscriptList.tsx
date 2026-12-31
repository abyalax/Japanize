import { Box, Text } from 'ink';
import { PALETTE } from '../shared/lib/theme.js';
import { useServices } from './services.js';

/** Screens that were left, oldest first, above the active screen. */
export function TranscriptList() {
  const { transcript } = useServices();
  return (
    <Box flexDirection="column" paddingX={1} flexShrink={0}>
      {transcript.entries().map((entry) => (
        <Box key={entry.id} flexDirection="column" marginBottom={1}>
          <Text color={PALETTE.muted}>
            {entry.time} › <Text color={PALETTE.warn}>{entry.command}</Text>
          </Text>
          {entry.lines.map((line, index) => (
            <Text
              key={`${entry.id}-${
                // biome-ignore lint/suspicious/noArrayIndexKey: <>
                index
              }`}
              dimColor
            >
              {'  '}
              {line}
            </Text>
          ))}
        </Box>
      ))}
    </Box>
  );
}
