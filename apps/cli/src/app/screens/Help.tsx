import { Box, Text } from 'ink';
import type React from 'react';
import { registry } from '../../commands/registry.js';
import { PALETTE } from '../../shared/lib/theme.js';

/**
 * Help screen with design system colors.
 * Based on docs/ui/cli-ui-design-systems.md
 *
 * Subperintah ditampilkan di bawah induknya dengan indentasi sesuai kedalaman jalur.
 */
export function Help(): React.JSX.Element {
  const commands = registry.all();
  let lastGroup = '';
  return (
    <Box flexDirection="column" paddingX={1}>
      <Text bold color={PALETTE.accent}>
        Daftar perintah
      </Text>
      {commands.map((c) => {
        const header = c.parent === null && c.group !== lastGroup;
        if (c.parent === null) lastGroup = c.group;
        const depth = c.path.length - 1;
        return (
          <Box key={c.path.join(' ')} flexDirection="column" marginTop={header ? 1 : 0} paddingLeft={depth * 2}>
            {header && (
              <Text bold color={PALETTE.accent}>
                {c.group}
              </Text>
            )}
            <Text>
              <Text bold color={PALETTE.warn}>
                {c.usage}
              </Text>{' '}
              — {c.summary}
              {c.aliases.length > 0 && <Text dimColor> (alias: {c.aliases.join(', ')})</Text>}
            </Text>
          </Box>
        );
      })}
      <Box marginTop={1}>
        <Text dimColor>Esc atau /clear untuk kembali ke dashboard.</Text>
      </Box>
    </Box>
  );
}
