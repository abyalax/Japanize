/** Konfirmasi reset progres belajar (y / n). */
import { Box, Text } from 'ink';
import type React from 'react';
import { PALETTE } from '../../../../shared/lib/theme.js';
import { Title } from './Shared.js';

export function ResetConfirmation(): React.JSX.Element {
  return (
    <Box flexDirection="column">
      <Title title="Reset progres belajar" />
      <Box marginTop={1} flexDirection="column">
        <Text color={PALETTE.warn}>⚠ Semua progres unit dan level awal akan dihapus. Statistik kata dan grammar tetap aman.</Text>
        <Text>
          Lanjutkan? <Text color={PALETTE.warn}>y</Text> ya · <Text color={PALETTE.warn}>n</Text> batal
        </Text>
      </Box>
    </Box>
  );
}
