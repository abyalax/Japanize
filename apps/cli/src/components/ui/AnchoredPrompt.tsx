/**
 * Prompt jawaban di raw mode. Kursor asli terminal diparkir di akhir teks yang diketik
 * (lib/cursorAnchor), sehingga preview IME muncul di tempat input, bukan di pojok kanan bawah.
 * Posisinya diukur dari layout Ink, jadi boleh berada di mana saja, termasuk di viewport tergulung.
 */

import { Box, type DOMElement, Text } from 'ink';
import type React from 'react';
import { useEffect, useId, useRef } from 'react';
import { clearCursorAnchor, displayWidth, measureOrigin, parkCursor, setCursorAnchor } from '../../shared/lib/cursorAnchor.js';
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
  const box = useRef<DOMElement>(null);
  const id = useId();

  // Didaftarkan saat render; posisinya baru dihitung ketika frame ditulis.
  if (focus) {
    setCursorAnchor(id, () => {
      const origin = measureOrigin(box.current);
      return origin && { row: origin.row, col: origin.col + displayWidth(prefix) + displayWidth(value) };
    });
  }
  useEffect(() => {
    if (focus) parkCursor();
    else clearCursorAnchor(id);
  });
  useEffect(() => () => clearCursorAnchor(id), [id]);

  return (
    <Box ref={box} marginTop={marginTop}>
      <Text color={color}>{prefix}</Text>
      <TextInput value={value} onChange={onChange} onSubmit={onSubmit} focus={focus} />
      {suffix}
    </Box>
  );
}
