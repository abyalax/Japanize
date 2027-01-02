import { Box, Text, useInput } from 'ink';
import { useRouteError } from 'react-router';
import { PALETTE } from '../shared/lib/theme.js';
import { useServices } from './services.js';
import { useCliText } from './useCliText.js';

/** Text-only error view: without a custom boundary React Router renders DOM nodes, which Ink rejects. */
export function RouteError() {
  const ui = useCliText();
  const error = useRouteError();
  const { paletteOpen, sidebarActive, setScreen } = useServices();
  useInput(
    (_input, key) => {
      if (key.escape) setScreen('dashboard');
    },
    { isActive: !paletteOpen && !sidebarActive },
  );
  return (
    <Box flexDirection="column" paddingX={1}>
      <Text color={PALETTE.warn}>Error: {error instanceof Error ? error.message : String(error)}</Text>
      <Text dimColor>{ui.escToDashboard}</Text>
    </Box>
  );
}
