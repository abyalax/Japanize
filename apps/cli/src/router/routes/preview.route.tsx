import { Box, Text } from 'ink';
import { PALETTE } from '../../lib/theme.js';
import { useServices } from '../../shell/services.js';
import { type CliRoute, SHELL_META } from '../types.js';

function previewRoute(title: string): CliRoute {
  function PreviewRoute() {
    useServices(); // re-render with the shell (theme changes)
    return (
      <Box flexDirection="column" padding={2}>
        <Text color={PALETTE.accent} bold>
          {title}
        </Text>
        <Text dimColor>Preview: fitur ini belum diimplementasi, segera hadir.</Text>
      </Box>
    );
  }
  return { meta: SHELL_META, Component: PreviewRoute };
}

export const sentencesRoute = previewRoute('Sentences');
export const kanjiRoute = previewRoute('Kanji');
export const grammarRoute = previewRoute('Grammar');
export const reviewRoute = previewRoute('Review');
