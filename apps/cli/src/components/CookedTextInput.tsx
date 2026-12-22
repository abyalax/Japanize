/**
 * CookedTextInput — input teks untuk IME Jepang. Saat aktif, memindahkan app ke cooked mode
 * (lib/inputModeManager) dan kursor terminal diparkir di sel input.
 *
 * Posisi input (tanpa override) = baris terakhir area layar, kolom 2 (lihat lib/layout.ts).
 * Dengan begitu posisinya hanya bergantung pada ukuran terminal, bukan pada tinggi header.
 * Pemakai harus menaruh komponen ini sebagai elemen terakhir di area layar (di bawah spacer flexGrow).
 */

import { Box, Text, useStdout } from 'ink';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { inputModeManager } from '../lib/inputModeManager.js';
import { BOTTOM_RESERVED_LINES } from '../lib/layout.js';
import { PALETTE } from '../lib/theme.js';

export interface CookedTextInputProps {
  placeholder?: string;
  initialValue?: string;
  onSubmit: (value: string) => void;
  onCancel?: () => void;
  label?: string;
  /** true = aktifkan cooked mode; false = tampilkan placeholder saja */
  active?: boolean;
  /** pindahkan kursor terminal ke sel input sebelum cooked mode (default: false) */
  useCursorHandoff?: boolean;
  /** override manual baris (1-based dari atas). Kosong = dihitung dari tinggi terminal. */
  cursorRow?: number;
  /** override manual kolom (1-based dari kiri). Kosong = 2. */
  cursorCol?: number;
}

/** Baris dan kolom sel input, 1-based. Hanya bergantung pada ukuran terminal. */
export function resolveAnchor(rows: number, cursorRow?: number, cursorCol?: number): { row: number; col: number } {
  if (cursorRow !== undefined && cursorCol !== undefined) return { row: cursorRow, col: cursorCol };
  return { row: Math.max(1, rows - BOTTOM_RESERVED_LINES), col: cursorCol ?? 2 };
}

export function CookedTextInput({
  placeholder = '',
  initialValue = '',
  onSubmit,
  onCancel,
  label = '',
  active = true,
  useCursorHandoff = false,
  cursorRow,
  cursorCol,
}: CookedTextInputProps): React.JSX.Element {
  const [isCookedMode, setIsCookedMode] = useState(false);
  const { stdout } = useStdout();

  // Callback dan posisi disimpan di ref: perubahan identitas callback dari parent (arrow inline)
  // atau resize tidak boleh memicu aktivasi ulang cooked mode di tengah pengetikan.
  const onSubmitRef = useRef(onSubmit);
  const onCancelRef = useRef(onCancel);
  onSubmitRef.current = onSubmit;
  onCancelRef.current = onCancel;
  const anchorRef = useRef<{ row: number; col: number } | null>(null);
  anchorRef.current = useCursorHandoff ? resolveAnchor(stdout.rows ?? 24, cursorRow, cursorCol) : null;

  // biome-ignore lint/correctness/useExhaustiveDependencies: <initialValue/label/useCursorHandoff hanya dibaca saat aktivasi; perubahan lain tidak boleh memicu ulang>
  useEffect(() => {
    if (!active) return;

    let disposed = false;
    let detach: (() => void) | null = null;

    const ready = (async () => {
      const anchor = anchorRef.current;
      const restore = await inputModeManager.enterCookedMode({
        prompt: label ? `${label} ` : '',
        cursorPosition: anchor ?? undefined,
        useCursorHandoff: anchor !== null,
      });
      if (disposed) {
        await restore();
        return restore;
      }
      const rl = inputModeManager.getActiveReadline();
      if (!rl) {
        await restore();
        throw new Error('Gagal membuat sesi readline');
      }
      if (initialValue) rl.write(initialValue);

      const onLine = (line: string) => onSubmitRef.current(line);
      const onSigint = () => onCancelRef.current?.();
      const onEscape = () => onCancelRef.current?.();
      rl.on('line', onLine);
      rl.on('SIGINT', onSigint);
      inputModeManager.setEscapeHandler(onEscape);
      detach = () => {
        rl.off('line', onLine);
        rl.off('SIGINT', onSigint);
        inputModeManager.setEscapeHandler(null);
      };
      setIsCookedMode(true);
      return restore;
    })().catch((error: unknown) => {
      console.error('Error activating cooked mode:', error);
      return null;
    });

    return () => {
      disposed = true;
      detach?.();
      void ready
        .then((restore) => restore?.())
        .catch((error: unknown) => {
          console.error('Error restoring input mode:', error);
        });
      setIsCookedMode(false);
    };
    // initialValue/label/useCursorHandoff hanya dibaca saat aktivasi; perubahan lain tidak boleh memicu ulang
  }, [active, initialValue, label, useCursorHandoff]);

  if (!active) {
    return (
      <Box marginTop={1}>
        <Text dimColor>{placeholder || 'Press Enter to activate input'}</Text>
      </Box>
    );
  }

  // Saat cooked mode aktif, output Ink ditahan; baris ini hanya terlihat sebelum aktivasi selesai.
  if (isCookedMode) {
    return (
      <Box marginTop={1}>
        <Text dimColor color={PALETTE.ok}>
          [IME Active - Use terminal input]
        </Text>
      </Box>
    );
  }

  return (
    <Box marginTop={1}>
      <Text color={PALETTE.accent}>{label ? `${label} ` : ''}</Text>
      <Text dimColor>{placeholder}</Text>
    </Box>
  );
}
