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
    { key: 'dataDir', label: text.setDataDir, value: settings.dataDir || 'data/' },
    { key: 'direction', label: text.setDirection, value: `${settings.direction} (${DIRECTION_LABEL[settings.direction]})` },
    { key: 'lessons', label: text.setLessons, value: settings.lessons },
    { key: 'mode', label: text.setMode, value: `${settings.mode} (${MODE_LABEL[settings.mode]})` },
    { key: 'count', label: text.setCount, value: settings.count === 0 ? text.setAll : String(settings.count) },
    { key: 'shuffle', label: text.setShuffle, value: formatBool(settings.shuffle) },
    { key: 'typo', label: text.setTypo, value: formatBool(settings.typo) },
    { key: 'hints', label: text.setHints, value: formatBool(settings.hints) },
    { key: 'strict', label: text.setStrict, value: formatBool(settings.strict) },
    { key: 'choices', label: text.setChoices, value: String(settings.choices) },
    { key: 'timer', label: text.setTimer, value: formatBool(settings.timer) },
    { key: 'sound', label: text.setSound, value: formatBool(settings.sound) },
    { key: 'audio', label: text.setAudio, value: formatBool(settings.audio) },
    { key: 'theme', label: text.setTheme, value: `${settings.theme} (${THEME_LABEL[settings.theme]})` },
  ];

  const maxLabel = Math.max(...rows.map((r) => r.label.length));

  return (
    <Box flexDirection="column" paddingX={1}>
      <Text bold color={PALETTE.accent}>
        {text.settingsHeading}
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
