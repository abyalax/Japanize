import { Box, Text, useInput } from 'ink';
import type React from 'react';
import { useState } from 'react';
import { PALETTE } from '../../../shared/lib/theme';

export interface MultipleChoiceProps<T = string> {
  /** Judul/pertanyaan yang ditampilkan di atas daftar pilihan */
  message: string;
  /** Daftar pilihan yang ditampilkan */
  options: readonly T[];
  /** Ambil label tampilan dari satu opsi (default: String(option)) */
  getLabel?: (option: T, index: number) => string;
  /** Callback saat user menekan Enter untuk konfirmasi pilihan yang disorot */
  onSubmit: (index: number, option: T) => void;
  /** Index yang sedang disorot (diatur dari luar komponen, controlled mode) */
  selectedIndex?: number | null;
  /** Index awal saat uncontrolled (default: 0) */
  initialIndex?: number;
  /** Apakah komponen aktif menerima input */
  isActive?: boolean;
  /** Override teks hint di baris bawah */
  hint?: string;
}

/**
 * Reusable multiple-choice list dengan keyboard navigation, generic untuk kasus apa pun
 * yang butuh "pilih satu dari N opsi" (mis. quiz pilihan ganda, menu konfirmasi >2 opsi, dsb).
 *
 * UX:
 * - ArrowUp/ArrowDown: navigasi antar pilihan (highlight saja, wrap-around di ujung list)
 * - Digit 1-9: lompat highlight langsung ke pilihan ke-n (tidak langsung submit)
 * - Enter: konfirmasi pilihan yang sedang disorot (menjalankan `onSubmit`)
 *
 * UI:
 * ```
 * ◆  Pilihan Ganda
 * │  ● example answer
 * │  ○ example answer
 * │  ○ example answer
 * │  ↑/↓ to navigate • Enter: confirm
 * └
 * ```
 *
 * Note: Jika `selectedIndex` diatur dari luar (controlled), komponen hanya menampilkan UI
 * dan sepenuhnya pasif terhadap keyboard input. Semua keyboard navigation (arrows, digit, Enter)
 * harus ditangani oleh parent component untuk mengubah `selectedIndex` dan menjalankan `onSubmit`.
 */
export function MultipleChoice<T = string>({
  message,
  options,
  getLabel = (option) => String(option),
  onSubmit,
  selectedIndex = null,
  initialIndex = 0,
  isActive = true,
  hint = '\u2191/\u2193 to navigate \u2022 Enter: confirm',
}: MultipleChoiceProps<T>): React.JSX.Element {
  const n = options.length;
  const clamp = (i: number) => Math.min(Math.max(i, 0), Math.max(n - 1, 0));

  // Internal state untuk uncontrolled mode
  const [internalIndex, setInternalIndex] = useState<number>(clamp(initialIndex));
  const controlled = selectedIndex !== null;
  const displayIndex = controlled ? clamp(selectedIndex as number) : internalIndex;

  useInput(
    (input, key) => {
      if (!isActive || n === 0) return;

      // Controlled mode: parent handles all keyboard input, component is passive
      if (controlled) return;

      // Arrow keys hanya navigasi (select/highlight), tidak langsung submit; wrap-around di ujung.
      if (key.upArrow) {
        setInternalIndex((prev) => (prev > 0 ? prev - 1 : n - 1));
        return;
      }
      if (key.downArrow) {
        setInternalIndex((prev) => (prev < n - 1 ? prev + 1 : 0));
        return;
      }

      // Digit shortcut juga hanya navigasi (select/highlight), tidak langsung submit.
      const digit = Number.parseInt(input, 10);
      if (!Number.isNaN(digit) && digit >= 1 && digit <= n) {
        setInternalIndex(digit - 1);
        return;
      }

      // Enter untuk submit action berdasarkan pilihan yang disorot
      if (key.return) {
        onSubmit(displayIndex, options[displayIndex] as T);
        return;
      }
    },
    { isActive: controlled ? false : isActive },
  );

  return (
    <Box flexDirection="column" marginTop={1}>
      <Text bold color={PALETTE.accent}>
        {'\u25C6  '}
        {message}
      </Text>

      {options.map((option, index) => {
        const selected = index === displayIndex;
        return (
          <Text key={getLabel(option, index)}>
            <Text color={PALETTE.muted}>{'\u2502  '}</Text>
            <Text color={selected ? PALETTE.white : undefined} dimColor={!selected}>
              {selected ? '\u25CF' : '\u25CB'} {getLabel(option, index)}
            </Text>
          </Text>
        );
      })}

      <Text>
        <Text color={PALETTE.muted}>{'\u2502  '}</Text>
        <Text dimColor>{hint}</Text>
      </Text>

      <Text color={PALETTE.muted}>{'\u2514'}</Text>
    </Box>
  );
}
