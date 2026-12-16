import { Box, Text, useInput } from 'ink';
import TextInput from 'ink-text-input';
import type React from 'react';
import { useState } from 'react';

export interface CommandPaletteProps {
  onSubmit: (line: string) => void;
  onCancel: () => void;
}

/** Input "/ perintah", dibuka dengan menekan "/" di Dashboard — analog prompt_toolkit REPL. */
export function CommandPalette({ onSubmit, onCancel }: CommandPaletteProps): React.JSX.Element {
  const [value, setValue] = useState('/');

  useInput((_input, key) => {
    if (key.escape) onCancel();
  });

  return (
    <Box borderStyle="round" borderColor="yellow" paddingX={1}>
      <Text color="yellow">{'\u276F '}</Text>
      <TextInput
        value={value}
        onChange={setValue}
        onSubmit={(line) => {
          onSubmit(line);
          setValue('/');
        }}
      />
      <Text dimColor> (Esc untuk batal)</Text>
    </Box>
  );
}
