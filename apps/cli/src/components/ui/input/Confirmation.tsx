import { Box, Text, useInput } from 'ink';
import type React from 'react';
import { useState } from 'react';
import { PALETTE } from '../../../shared/lib/theme.js';

export interface ConfirmationProps {
  /** Pesan konfirmasi yang ditampilkan */
  message: string;
  /** Label untuk opsi Yes (default: "Yes") */
  yesLabel?: string;
  /** Label untuk opsi No (default: "No") */
  noLabel?: string;
  /** Callback saat user memilih Yes */
  onYes: () => void;
  /** Callback saat user memilih No */
  onNo: () => void;
  /** Pilihan yang sedang disorot (diatur dari luar komponen) */
  choice?: 'yes' | 'no' | null;
  /** Apakah komponen aktif menerima input */
  isActive?: boolean;
}

export type ConfirmationChoice = 'yes' | 'no' | null;

/**
 * Reusable confirmation dialog dengan keyboard navigation.
 *
 * UX:
 * - ArrowLeft/ArrowRight: navigasi antar pilihan (hanya highlight)
 * - Y/y/yes: highlight Yes
 * - N/n/no: highlight No
 * - Enter: konfirmasi pilihan yang disorot (execute action)
 *
 * UI:
 * ```
 * │
 * ◆  Example confirmation. Continue?
 * ╰─❯  ● Yes / ○ No
 * ```
 *
 * Note: Jika `choice` diatur dari luar (controlled), komponen hanya menampilkan UI
 * dan sepenuhnya pasif terhadap keyboard input. Semua keyboard navigation (arrows, Y/N, Enter)
 * harus ditangani oleh parent component untuk mengubah `choice` dan menjalankan action.
 */
export function Confirmation({
  message,
  yesLabel = 'Yes',
  noLabel = 'No',
  onYes,
  onNo,
  choice = null,
  isActive = true,
}: ConfirmationProps): React.JSX.Element {
  // Internal state untuk uncontrolled mode
  const [internalChoice, setInternalChoice] = useState<ConfirmationChoice>(null);
  const displayChoice = choice !== null ? choice : internalChoice;

  useInput(
    (input, key) => {
      if (!isActive) return;

      // Controlled mode: parent handles all keyboard input, component is passive
      if (choice !== null) {
        return;
      }

      const low = input.toLowerCase();

      // Uncontrolled mode: component handles all keyboard navigation
      // Arrow keys hanya navigasi (select/highlight), tidak langsung submit
      // ArrowLeft → Yes, ArrowRight → No (reversed)
      if (key.leftArrow) {
        setInternalChoice('yes');
        return;
      }
      if (key.rightArrow) {
        setInternalChoice('no');
        return;
      }

      // Y/N shortcuts juga hanya navigasi (select/highlight), tidak langsung submit
      if (low === 'y' || low === 'yes') {
        setInternalChoice('yes');
        return;
      }

      if (low === 'n' || low === 'no') {
        setInternalChoice('no');
        return;
      }

      // Enter untuk submit action berdasarkan pilihan yang disorot
      if (key.return) {
        if (displayChoice === 'yes') {
          onYes();
          setInternalChoice(null);
        } else {
          onNo();
          setInternalChoice(null);
        }
        return;
      }
    },
    { isActive: choice === null ? isActive : false },
  );

  return (
    <Box flexDirection="column" marginTop={1}>
      <Box flexDirection="column" alignSelf="flex-start">
        <Text bold color={PALETTE.accent}>
          {'◆  '}
          {message}
        </Text>
      </Box>

      <Box flexDirection="column">
        <Text color={PALETTE.white}>{'│'}</Text>

        <Text>
          <Text color={PALETTE.white}>{'╰─❯  '}</Text>
          <Text
            color={displayChoice === 'yes' ? PALETTE.white : undefined}
            dimColor={displayChoice === 'no' || displayChoice === null}
          >
            {displayChoice === 'yes' ? '●' : '○'} {yesLabel}
          </Text>
          <Text dimColor>{' / '}</Text>
          <Text
            color={displayChoice === 'no' ? PALETTE.white : undefined}
            dimColor={displayChoice === 'yes' || displayChoice === null}
          >
            {displayChoice === 'no' ? '●' : '○'} {noLabel}
          </Text>
          <Text dimColor>{'  '}</Text>
          <Text dimColor>{displayChoice === null ? '(← → or Y/N)' : '(Enter to confirm)'}</Text>
        </Text>
      </Box>
    </Box>
  );
}
