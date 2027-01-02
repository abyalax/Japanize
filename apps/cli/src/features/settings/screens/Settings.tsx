import { useCliText } from '../../../shell/useCliText.js';
/** Tampilan tabel semua pengaturan. */

import type { DB } from '@japanize/database';
import { loadSettings } from '@japanize/database';
import { DIRECTION_LABEL, MODE_LABEL, type Settings, THEME_LABEL } from '@japanize/shared';
import { Box, Text } from 'ink';
import type React from 'react';
import { PALETTE } from '../../../shared/lib/theme';

export interface SettingsProps {
  db: DB;
}

function formatBool(value: boolean): string {
  return value ? 'on' : 'off';
}

/**
 * Settings screen with design system colors.
 * Based on docs/ui/cli-ui-design-systems.md
 */
export function SettingsScreen({ db }: SettingsProps): React.JSX.Element {
  const text = useCliText();
  const settings = loadSettings(db);

  const rows: { key: keyof Settings; label: string; value: string }[] = [
    { key: 'dataDir', label: 'Folder data', value: settings.dataDir || 'data/' },
    { key: 'direction', label: 'Arah', value: `${settings.direction} (${DIRECTION_LABEL[settings.direction]})` },
    { key: 'lessons', label: 'Pelajaran', value: settings.lessons },
    { key: 'mode', label: 'Mode', value: `${settings.mode} (${MODE_LABEL[settings.mode]})` },
    { key: 'count', label: 'Jumlah soal', value: settings.count === 0 ? 'semua' : String(settings.count) },
    { key: 'shuffle', label: 'Acak', value: formatBool(settings.shuffle) },
    { key: 'typo', label: 'Toleransi typo', value: formatBool(settings.typo) },
    { key: 'hints', label: 'Petunjuk', value: formatBool(settings.hints) },
    { key: 'strict', label: 'Strict', value: formatBool(settings.strict) },
    { key: 'choices', label: 'Jumlah pilihan', value: String(settings.choices) },
    { key: 'timer', label: 'Timer', value: formatBool(settings.timer) },
    { key: 'sound', label: 'Efek suara', value: formatBool(settings.sound) },
    { key: 'audio', label: 'Pelafalan', value: formatBool(settings.audio) },
    { key: 'theme', label: 'Tema TUI', value: `${settings.theme} (${THEME_LABEL[settings.theme]})` },
  ];

  const maxLabel = Math.max(...rows.map((r) => r.label.length));

  return (
    <Box flexDirection="column" paddingX={1}>
      <Text bold color={PALETTE.accent}>
        Pengaturan
      </Text>
      {rows.map((row) => (
        <Box key={String(row.key)}>
          <Text dimColor>{row.label.padEnd(maxLabel + 2)}</Text>
          <Text>{row.value}</Text>
        </Box>
      ))}
      <Box marginTop={1}>
        <Text dimColor>{text.settingsUsage}</Text>
      </Box>
    </Box>
  );
}
