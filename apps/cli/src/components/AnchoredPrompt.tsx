/**
 * Prompt jawaban di raw mode. Kursor asli terminal diparkir di akhir teks yang diketik
 * (lib/cursorAnchor), sehingga preview IME muncul di tempat input, bukan di pojok kanan bawah.
 *
 * Prompt harus berada di bawah area layar (lihat lib/layout.ts): trailingLines = jumlah baris
 * di bawah baris input di dalam komponen induknya (mis. hint).
 */

import { Box, Text, useStdout } from 'ink';
import type React from 'react';
import { useEffect, useId } from 'react';
import { clearCursorAnchor, displayWidth, setCursorAnchor } from '../lib/cursorAnchor.js';
import { BOTTOM_RESERVED_LINES, STATUS_BAR_LINES } from '../lib/layout.js';
import { PALETTE } from '../lib/theme.js';
import { TextInput } from './input/TextInput.js';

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
  /** jika true, hanya memperhitungkan STATUS_BAR_LINES (3), bukan BOTTOM_RESERVED_LINES (5) */
  statusBarOnly?: boolean;
  /** whether the input should receive keyboard focus (default true) */
  focus?: boolean;
}

export function AnchoredPrompt({
  prefix,
  value,
  onChange,
  onSubmit,
  trailingLines = 0,
  color = PALETTE.accent,
  statusBarOnly = false,
  focus = true,
}: AnchoredPromptProps): React.JSX.Element {
  const { stdout } = useStdout();
  const id = useId();
  const rows = stdout.rows ?? 24;
  const reservedLines = statusBarOnly ? STATUS_BAR_LINES : BOTTOM_RESERVED_LINES;
  const row = Math.max(1, rows - reservedLines - trailingLines);
  // root Quiz/GrammarTranslate memakai paddingX 1 (kolom 2 = awal konten), lalu prefix, lalu value
  const col = 2 + displayWidth(prefix) + displayWidth(value);

  // Di-set saat render: frame Ink berikutnya ditulis setelah render, jadi anchor sudah siap.
  setCursorAnchor(id, { row, col });
  useEffect(() => () => clearCursorAnchor(id), [id]);

  return (
    <Box marginTop={1}>
      <Text color={color}>{prefix}</Text>
      <TextInput value={value} onChange={onChange} onSubmit={onSubmit} focus={focus} />
    </Box>
  );
}
