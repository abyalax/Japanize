/**
 * Prompt jawaban di raw mode. Kursor asli terminal diparkir di akhir teks yang diketik
 * (lib/cursorAnchor), sehingga preview IME muncul di tempat input, bukan di pojok kanan bawah.
 *
 * Prompt harus berada di bawah area layar (lihat lib/layout.ts): trailingLines = jumlah baris
 * di bawah baris input di dalam komponen induknya (mis. hint).
 */

import { Box, Text, useStdout } from 'ink';
import TextInput from 'ink-text-input';
import type React from 'react';
import { useEffect, useId } from 'react';
import { clearCursorAnchor, displayWidth, setCursorAnchor } from '../lib/cursorAnchor.js';
import { BOTTOM_RESERVED_LINES } from '../lib/layout.js';

export interface AnchoredPromptProps {
  /** teks sebelum input, mis. "jawab (Jepang) ❯ " */
  prefix: string;
  value: string;
  onChange: (v: string) => void;
  onSubmit: (v: string) => void;
  /** baris di bawah baris input di dalam induknya (default 0) */
  trailingLines?: number;
  /** warna prefix */
  color?: string;
}

export function AnchoredPrompt({
  prefix,
  value,
  onChange,
  onSubmit,
  trailingLines = 0,
  color = 'blue',
}: AnchoredPromptProps): React.JSX.Element {
  const { stdout } = useStdout();
  const id = useId();
  const rows = stdout.rows ?? 24;
  const row = Math.max(1, rows - BOTTOM_RESERVED_LINES - trailingLines);
  // root Quiz/GrammarTranslate memakai paddingX 1 (kolom 2 = awal konten), lalu prefix, lalu value
  const col = 2 + displayWidth(prefix) + displayWidth(value);

  // Di-set saat render: frame Ink berikutnya ditulis setelah render, jadi anchor sudah siap.
  setCursorAnchor(id, { row, col });
  useEffect(() => () => clearCursorAnchor(id), [id]);

  return (
    <Box marginTop={1}>
      <Text color={color}>{prefix}</Text>
      <TextInput value={value} onChange={onChange} onSubmit={onSubmit} />
    </Box>
  );
}
