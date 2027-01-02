/** Panduan saat data konten belum ada (dataCheck, atau peta tanpa data). */
import { Box, Text } from 'ink';
import type React from 'react';
import { PALETTE } from '../../../../shared/lib/theme.js';
import { useCliText } from '../../../../shell/useCliText.js';
import { Keys, Title } from './Shared.js';

export function DataGuide({ title, hint }: { title: string; hint: string }): React.JSX.Element {
  const text = useCliText();
  return (
    <Box flexDirection="column">
      <Title title={title} />
      <Box marginTop={1} flexDirection="column">
        <Text color={PALETTE.warn}>{text.noContent}</Text>
        <Text>
          {text.setEnvPre} <Text color={PALETTE.warn}>JAPANIZE_DATA</Text> {text.setEnvPost}{' '}
          <Text color={PALETTE.warn}>/data {'<folder>'}</Text>.
        </Text>
        <Text dimColor>{text.bundledExample}: data/sample</Text>
      </Box>
      <Box marginTop={1}>
        <Keys text={hint} />
      </Box>
    </Box>
  );
}
