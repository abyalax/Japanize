import { Box, Text } from 'ink';
import type React from 'react';
import { registry } from '../lib/commands.js';

/**
 * Help screen with design system colors.
 * Based on docs/ui/cli-ui-design-systems.md
 */
export function Help(): React.JSX.Element {
  const commands = registry.commands();
  let lastGroup = '';
  return (
    <Box flexDirection="column" paddingX={1}>
      <Text bold color="blue">
        Daftar perintah
      </Text>
      {commands.map((c) => {
        const header = c.group !== lastGroup;
        lastGroup = c.group;
        return (
          <Box key={c.name} flexDirection="column" marginTop={header ? 1 : 0}>
            {header && (
              <Text bold color="blue">
                {c.group}
              </Text>
            )}
            <Text>
              <Text bold color="yellow">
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
