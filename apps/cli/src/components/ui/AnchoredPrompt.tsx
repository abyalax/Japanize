/**
 * Prompt jawaban di raw mode. Kursor asli terminal (dan preview IME) berada di sel input karena
 * TextInput memarkirnya di sana (lib/cursorAnchor).
 */

import { Box, Text } from 'ink';
import type React from 'react';
import { PALETTE } from '../../shared/lib/theme.js';
import { TextInput } from './input/TextInput.js';

export interface AnchoredPromptProps {
  /** teks sebelum input, mis. "jawab (Jepang) ❯ " */
  prefix: string;
  value: string;
  onChange: (v: string) => void;
  onSubmit: (v: string) => void;
  /** warna prefix */
  color?: string;
  /** whether the input should receive keyboard focus (default true) */
  focus?: boolean;
  marginTop?: number;
  /** teks setelah input */
  suffix?: React.ReactNode;
}

export function AnchoredPrompt({
  prefix,
  value,
  onChange,
  onSubmit,
  color = PALETTE.accent,
  focus = true,
  marginTop = 1,
  suffix,
}: AnchoredPromptProps): React.JSX.Element {
  return (
    <Box marginTop={marginTop}>
      <Text color={color}>{prefix}</Text>
      <TextInput value={value} onChange={onChange} onSubmit={onSubmit} focus={focus} />
      {suffix}
    </Box>
  );
}
