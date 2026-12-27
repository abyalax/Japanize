/** Panduan saat data konten belum ada (dataCheck, atau peta tanpa data). */
import { Box, Text } from 'ink';
import type React from 'react';
import { PALETTE } from '../../../../shared/lib/theme.js';
import { Keys, Title } from './Shared.js';

export function DataGuide({ title, hint }: { title: string; hint: string }): React.JSX.Element {
  return (
    <Box flexDirection="column">
      <Title title={title} />
      <Box marginTop={1} flexDirection="column">
        <Text color={PALETTE.warn}>⚠ Belum ada konten.</Text>
        <Text>
          Set env <Text color={PALETTE.warn}>JAPANIZE_DATA</Text> ke folder berisi kosakata.csv, atau jalankan{' '}
          <Text color={PALETTE.warn}>/data {'<folder>'}</Text>.
        </Text>
        <Text dimColor>Contoh bawaan: data/sample</Text>
      </Box>
      <Box marginTop={1}>
        <Keys text={hint} />
      </Box>
    </Box>
  );
}
