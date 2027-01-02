import { Box, Text } from 'ink';
import { PALETTE } from '../../shared/lib/theme.js';
import { useServices } from '../../shell/services.js';
import { useScreenSummary } from '../../shell/transcript.js';
import { useCliText } from '../../shell/useCliText.js';
import { type CliRoute, SHELL_META } from '../types.js';

function previewRoute(title: string): CliRoute {
  function PreviewRoute() {
    useServices(); // re-render with the shell (theme changes)
    const text = useCliText();
    useScreenSummary(['Preview: belum diimplementasi']);
    return (
      <Box flexDirection="column" padding={2}>
        <Text color={PALETTE.accent} bold>
          {title}
        </Text>
        <Text dimColor>{text.previewSoon}</Text>
      </Box>
    );
  }
  return { meta: SHELL_META, Component: PreviewRoute };
}

export const sentencesRoute = previewRoute('Sentences');
export const kanjiRoute = previewRoute('Kanji');
export const grammarRoute = previewRoute('Grammar');
export const reviewRoute = previewRoute('Review');
